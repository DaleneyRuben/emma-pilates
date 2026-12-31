import { randomUUID } from 'node:crypto';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  at,
  type HealthPauseWorld,
  startHealthPauseWorld,
  today,
} from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

describe('the founder place after voiding the sale that cost it', () => {
  let world: HealthPauseWorld;
  let branchId: string;
  beforeAll(async () => {
    world = await startHealthPauseWorld();
    branchId = (
      await world.prisma.branch.findFirstOrThrow({ where: { name: 'Centro' } })
    ).id;
  });
  afterAll(async () => {
    await world?.stop();
  });
  const after = (hours: number) =>
    new Date(today.getTime() + hours * 3_600_000);
  let placeNumber = 9_100;
  type Client = Awaited<ReturnType<typeof world.newClient>>;
  const cash = (client: Client, startsOn: string, now: Date) =>
    world.commands(now).recordCashPayment(
      {
        clientId: client.clientId,
        planId: eightClasses.id,
        branchId,
        startsOn,
      },
      world.administrator,
      randomUUID(),
    );
  const voidSale = (paymentId: string, now: Date) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now,
    });
  // Her plan would run to December; the sale cuts it to 24 September and the
  // new plan runs out on 24 October.
  const lostAfterTheCut = async (
    name: string,
    endsOn: string,
    night = '2026-11-05',
  ) => {
    const client = await world.newClient(name);
    await world.sell(client.clientId, '2026-09-01', endsOn, 0);
    const { id } = await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: (placeNumber += 1),
        since: at('2026-09-01'),
      },
    });
    const sale = await cash(client, '2026-09-25', after(1));
    await createFounderMembershipJob(
      world.prisma,
      () => at(night),
      recordNotification,
    ).execute();
    const status = async () =>
      (
        await world.prisma.founderMembership.findUniqueOrThrow({
          where: { id },
        })
      ).status;
    expect(await status()).toBe('LOST');
    return { client, sale, status, id };
  };

  it('gives the founder place back when the cut had cost it', async () => {
    const { client, sale, status, id } = await lostAfterTheCut(
      'Fundadora perdida',
      '2026-12-15',
    );
    await voidSale(sale.id, at('2026-11-10'));
    expect(await status()).toBe('ACTIVE');
    await expect(
      world.prisma.auditRecord.count({
        where: {
          actionCode: 'founder_membership.recovered',
          targetId: id,
          correlationId: sale.id,
        },
      }),
    ).resolves.toBe(1);
    await expect(
      world.prisma.notification.count({
        where: {
          accountId: client.accountId,
          type: 'founder_membership_recovered',
        },
      }),
    ).resolves.toBe(1);
  });

  it('leaves the place lost when she would have lost it anyway', async () => {
    const early = await lostAfterTheCut('Perdida igual', '2026-10-15');
    await voidSale(early.sale.id, at('2026-11-10'));
    expect(await early.status()).toBe('LOST');
    // Kept that day, but the plan ran out long before the void.
    const late = await lostAfterTheCut('Perdida después', '2026-11-10');
    await voidSale(late.sale.id, at('2026-12-20'));
    expect(await late.status()).toBe('LOST');
  });

  it('leaves the place lost when she left a gap of her own later', async () => {
    // Whole, her plan ends on 5 November; the next one starts on the 20th.
    const { client, sale, status } = await lostAfterTheCut(
      'Hueco después',
      '2026-11-05',
      '2026-11-02',
    );
    await cash(client, '2026-11-20', at('2026-11-20'));
    await voidSale(sale.id, at('2026-11-25'));
    expect(await status()).toBe('LOST');
  });

  it('gives it back when what she bought later left no gap', async () => {
    const { client, sale, status } = await lostAfterTheCut(
      'Sin hueco',
      '2026-11-15',
      '2026-11-02',
    );
    await cash(client, '2026-11-20', at('2026-11-20'));
    await voidSale(sale.id, at('2026-11-25'));
    expect(await status()).toBe('ACTIVE');
  });

  it('gives it back when the studio confirmed her next transfer late', async () => {
    const { client, sale, status } = await lostAfterTheCut(
      'Revisión tardía',
      '2026-11-05',
      '2026-11-02',
    );
    const receipt = await world.readyReceipt(world.assistant.accountId);
    const { id } = await world
      .commands(at('2026-11-08'))
      .recordFrontDeskTransfer(
        {
          clientId: client.clientId,
          planId: eightClasses.id,
          branchId,
          startsOn: '2026-11-08',
          imageAssetId: receipt.id,
        },
        world.assistant,
        randomUUID(),
      );
    await world
      .commands(at('2026-11-15'))
      .confirmTransfer({ paymentId: id }, world.administrator);
    await voidSale(sale.id, at('2026-11-20'));
    expect(await status()).toBe('ACTIVE');
  });

  it('leaves a place lost before for another reason', async () => {
    const client = await world.newClient('Perdida antes');
    await world.sell(client.clientId, '2026-09-01', '2026-12-15', 0);
    const { id } = await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: 9_400,
        since: at('2026-06-01'),
        status: 'LOST',
        reason: 'gap',
        lostAt: at('2026-09-10'),
      },
    });
    const sale = await cash(client, '2026-09-25', after(1));
    await voidSale(sale.id, at('2026-11-10'));
    await expect(
      world.prisma.founderMembership.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({ status: 'LOST' });
  });

  // Her plan runs out on 24 September; the wrong sale is made two days later.
  const wrongStart = async (name: string, startsOn: string) => {
    const client = await world.newClient(name);
    await world.sell(client.clientId, '2026-09-01', '2026-09-24', 0);
    const { id } = await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: (placeNumber += 1),
        since: at('2026-09-01'),
      },
    });
    const sale = await cash(client, startsOn, at('2026-09-26'));
    const status = async () =>
      (
        await world.prisma.founderMembership.findUniqueOrThrow({
          where: { id },
        })
      ).status;
    return { sale, status };
  };

  it('gives it back when the voided sale itself started too late', async () => {
    const { sale, status } = await wrongStart('Fecha errada', '2026-10-10');
    expect(await status()).toBe('LOST');
    await voidSale(sale.id, at('2026-09-26'));
    expect(await status()).toBe('ACTIVE');
  });

  it('keeps it when the voided sale started in time', async () => {
    const { sale, status } = await wrongStart('Fecha a tiempo', '2026-09-28');
    expect(await status()).toBe('ACTIVE');
    await voidSale(sale.id, at('2026-09-26'));
    expect(await status()).toBe('ACTIVE');
  });

  it('leaves it lost when that sale is voided after her days to renew', async () => {
    const { sale, status } = await wrongStart('Anulada tarde', '2026-10-10');
    await voidSale(sale.id, at('2026-10-30'));
    expect(await status()).toBe('LOST');
  });
});
