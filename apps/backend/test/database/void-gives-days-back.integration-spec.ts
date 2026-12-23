import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  at,
  day,
  type HealthPauseWorld,
  startHealthPauseWorld,
  today,
} from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

describe('voiding the sale that cut the current plan short', () => {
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
  const first = async (client: Client) =>
    (await world.plansOf(client.clientId))[0];
  const dates = async (client: Client) =>
    (await world.plansOf(client.clientId)).map((plan) =>
      plan.replace(/, .*, /, ' '),
    );
  /** Her plan, with no classes left, and the sale that cut it to the 24th. */
  const cut = async (name: string) => {
    const client = await world.newClient(name);
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-15',
      0,
    );
    const sale = await cash(client, '2026-09-25', after(1));
    expect(await first(client)).toBe('2026-09-01 → 2026-09-24, 0, ACTIVE');
    return { client, plan, sale };
  };
  const whole = '2026-09-01 → 2026-10-15, 0, ACTIVE';
  const courtesy = (client: Client) =>
    createPrismaCourtesyAccess(world.prisma, { now: () => today }).grant(
      { clientId: client.clientId, endsOn: day('2026-10-30') },
      world.administrator,
      randomUUID(),
    );

  it('gives them back after a cash sale, and says so in the audit', async () => {
    const { client, plan, sale } = await cut('Efectivo');
    await voidSale(sale.id, after(2));
    expect(await first(client)).toBe(whole);
    await expect(
      world.prisma.auditRecord.findFirstOrThrow({
        where: { actionCode: 'subscription.end_restored', targetId: plan.id },
      }),
    ).resolves.toMatchObject({
      actorAccountId: world.administrator.accountId,
      correlationId: sale.id,
      metadata: { previousEndsOn: '2026-09-24', endsOn: '2026-10-15' },
    });
  });

  it('gives them back after a transfer sent from the app', async () => {
    const client = await world.newClient('App');
    await world.sell(client.clientId, '2026-09-01', '2026-10-15', 0);
    const confirm = await world.sendTransfer(client, after(1));
    await confirm(after(2));
    expect(await first(client)).toBe('2026-09-01 → 2026-09-20, 0, ACTIVE');
    const sale = await world.prisma.payment.findFirstOrThrow({
      where: { clientId: client.clientId, method: 'TRANSFER' },
    });
    await voidSale(sale.id, after(3));
    expect(await first(client)).toBe(whole);
  });

  it('gives them back after a transfer at reception', async () => {
    const client = await world.newClient('Recepción');
    await world.sell(client.clientId, '2026-09-01', '2026-10-15', 0);
    const receipt = await world.readyReceipt(world.assistant.accountId);
    const { id } = await world.commands(after(1)).recordFrontDeskTransfer(
      {
        clientId: client.clientId,
        planId: eightClasses.id,
        branchId,
        startsOn: '2026-09-25',
        imageAssetId: receipt.id,
      },
      world.assistant,
      randomUUID(),
    );
    await world
      .commands(after(2))
      .confirmTransfer({ paymentId: id }, world.administrator);
    expect(await first(client)).toBe('2026-09-01 → 2026-09-24, 0, ACTIVE');
    await voidSale(id, after(3));
    expect(await first(client)).toBe(whole);
  });

  it('gives them back when the new plan was already running', async () => {
    const { client, sale } = await cut('En curso');
    await voidSale(sale.id, at('2026-09-28'));
    expect(await first(client)).toBe(whole);
  });

  it('gives no extra day when the old end has passed', async () => {
    const { client, sale } = await cut('Ya pasó');
    await voidSale(sale.id, at('2026-10-20'));
    expect(await first(client)).toBe(whole);
  });

  it('revives the plan it replaced on its first day', async () => {
    const client = await world.newClient('Mismo día');
    await world.sell(client.clientId, '2026-09-21', '2026-10-20', 0);
    const sale = await cash(client, '2026-09-21', after(1));
    expect(await first(client)).toMatch('EXPIRED');
    await voidSale(sale.id, after(2));
    expect(await first(client)).toBe('2026-09-21 → 2026-10-20, 0, ACTIVE');
  });

  it('leaves a plan nobody cut as it was', async () => {
    const client = await world.newClient('Sin corte');
    await world.sell(client.clientId, '2026-09-01', '2026-10-15');
    const sale = await cash(client, '2026-10-16', after(1));
    await voidSale(sale.id, after(2));
    expect(await first(client)).toBe('2026-09-01 → 2026-10-15, 5, ACTIVE');
  });

  it('gives a courtesy back with its classes, and she can book', async () => {
    const client = await world.newClient('Cortesía');
    await courtesy(client);
    const sale = await cash(client, '2026-09-22', after(1));
    expect(await first(client)).toBe('2026-09-21 → 2026-09-21, 16, ACTIVE');
    await voidSale(sale.id, after(2));
    expect(await first(client)).toBe('2026-09-21 → 2026-10-30, 16, ACTIVE');
    const session = await world.session('2026-09-23');
    await new PrismaBookingCommands(world.prisma, () => after(3)).create(
      { sessionId: session.id },
      client,
    );
    expect(await first(client)).toBe('2026-09-21 → 2026-10-30, 15, ACTIVE');
  });

  it('keeps a founder until her plan really ends', async () => {
    const { client, sale } = await cut('Fundadora');
    const { id } = await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: 9_002,
        since: at('2026-09-01'),
      },
    });
    await voidSale(sale.id, after(2));
    const statusOn = async (night: string) => {
      await createFounderMembershipJob(
        world.prisma,
        () => at(night),
        recordNotification,
      ).execute();
      return (
        await world.prisma.founderMembership.findUniqueOrThrow({
          where: { id },
        })
      ).status;
    };
    await expect(statusOn('2026-10-10')).resolves.toBe('ACTIVE');
    await expect(statusOn('2026-10-30')).resolves.toBe('LOST');
  });

  // Her plan would run to December; the sale cuts it to 24 September and the
  // new plan runs out on 24 October.
  const lostAfterTheCut = async (name: string, endsOn: string) => {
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
      () => at('2026-11-05'),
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
    await voidSale(sale.id, after(2));
    await expect(
      world.prisma.founderMembership.findUniqueOrThrow({ where: { id } }),
    ).resolves.toMatchObject({ status: 'LOST' });
  });

  describe('when something changed after the cut', () => {
    // She had an unmarked class inside the pause, so the plan may be paused.
    const paused = async (name: string) => {
      const sold = await cut(name);
      await world.book(sold.plan, '2026-09-20', { attendance: 'NO_SHOW' });
      const pause = await world.grant(
        sold.client.clientId,
        '2026-09-20',
        '2026-09-22',
        { now: after(2) },
      );
      expect(await first(sold.client)).toMatch('2026-09-01 → 2026-09-27');
      return { ...sold, pause };
    };

    it('keeps the days of a health pause and adds the cut ones', async () => {
      const { client, sale } = await paused('Con pausa');
      await voidSale(sale.id, after(3));
      expect(await first(client)).toMatch('2026-09-01 → 2026-10-18');
    });

    it('keeps only the day she was paused when that pause ends early', async () => {
      const { client, sale } = await paused('Pausa terminada');
      const pause = await world.prisma.healthPause.findFirstOrThrow({
        where: { clientId: client.clientId },
      });
      await voidSale(sale.id, after(3));
      await world
        .pauses(after(4))
        .end({ id: pause.id, version: pause.version }, world.administrator);
      // The one day she was paused stays hers.
      expect(await first(client)).toMatch('2026-09-01 → 2026-10-16');
    });

    it('stops the day before a real plan that follows, and gives the rest when that one is voided', async () => {
      const client = await world.newClient('Otra venta');
      await world.sell(client.clientId, '2026-09-01', '2026-12-15', 0);
      const sale = await cash(client, '2026-09-25', after(1));
      const next = await cash(client, '2026-10-25', at('2026-09-26'));
      await voidSale(sale.id, at('2026-09-27'));
      expect(await dates(client)).toEqual([
        '2026-09-01 → 2026-10-24 ACTIVE',
        '2026-09-25 → 2026-09-26 ACTIVE',
        '2026-10-25 → 2026-11-23 ACTIVE',
      ]);
      await voidSale(next.id, at('2026-09-28'));
      expect(await first(client)).toBe('2026-09-01 → 2026-12-15, 0, ACTIVE');
    });

    it('gives the first plan its days when the later sale is voided first', async () => {
      const client = await world.newClient('Al revés');
      await world.sell(client.clientId, '2026-09-01', '2026-12-15', 0);
      const sale = await cash(client, '2026-09-25', after(1));
      const next = await cash(client, '2026-10-25', at('2026-09-26'));
      await voidSale(next.id, at('2026-09-27'));
      await voidSale(sale.id, at('2026-09-28'));
      expect(await dates(client)).toEqual([
        '2026-09-01 → 2026-12-15 ACTIVE',
        '2026-09-25 → 2026-09-27 ACTIVE',
        expect.stringMatching('2026-10-25 → 2026-09-26'),
      ]);
    });

    it('still confirms the next plan in review for the day she bought', async () => {
      const client = await world.newClient('En revisión');
      await world.sell(client.clientId, '2026-09-01', '2026-12-15', 0);
      const sale = await cash(client, '2026-09-21', after(1));
      const receipt = await world.readyReceipt(world.assistant.accountId);
      const { id } = await world.commands(after(2)).recordFrontDeskTransfer(
        {
          clientId: client.clientId,
          planId: eightClasses.id,
          branchId,
          startsOn: '2026-10-25',
          imageAssetId: receipt.id,
        },
        world.assistant,
        randomUUID(),
      );
      await voidSale(sale.id, after(3));
      expect(await first(client)).toBe('2026-09-01 → 2026-12-15, 0, ACTIVE');
      await world
        .commands(after(4))
        .confirmTransfer({ paymentId: id }, world.administrator);
      expect(await dates(client)).toEqual([
        '2026-09-01 → 2026-10-24 ACTIVE',
        expect.stringMatching('2026-09-21 → 2026-09-20'),
        '2026-10-25 → 2026-11-23 ACTIVE',
      ]);
    });
  });
});
