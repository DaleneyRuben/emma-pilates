import { randomUUID } from 'node:crypto';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import { createPrismaCourtesyAccess } from '../../src/booking/payments/prisma-courtesy-access';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import {
  day,
  type HealthPauseWorld,
  startHealthPauseWorld,
  today,
} from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

describe('voiding the sale that cut a courtesy short', () => {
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
  const courtesy = (client: Client) =>
    createPrismaCourtesyAccess(world.prisma, { now: () => today }).grant(
      { clientId: client.clientId, endsOn: day('2026-10-30') },
      world.administrator,
      randomUUID(),
    );

  it('keeps her on a waitlist for a day the courtesy covers again', async () => {
    const client = await world.newClient('En espera');
    await courtesy(client);
    const covered = await world.prisma.waitlistEntry.create({
      data: {
        sessionId: (await world.session('2026-10-05')).id,
        clientId: client.clientId,
        joinedAt: today,
        joinedByAccountId: client.accountId,
      },
    });
    const sale = await cash(client, '2026-09-22', after(1));
    await voidSale(sale.id, after(2));
    await expect(
      world.prisma.waitlistEntry.findUniqueOrThrow({
        where: { id: covered.id },
      }),
    ).resolves.toMatchObject({ closedAt: null });
  });

  describe('a guest pass cut by a plan and replaced by a courtesy', () => {
    const passThenBoth = async (name: string) => {
      const host = await world.newClient(`Anfitriona ${name}`);
      const client = await world.newClient(name);
      await world.prisma.$transaction((transaction) =>
        openGuestPass(transaction, {
          hostClientId: host.clientId,
          friendClientId: client.clientId,
          authorAccountId: world.administrator.accountId,
          now: today,
        }),
      );
      const { courtesySubscriptionId: id } =
        await world.prisma.guestPass.findFirstOrThrow({
          where: { friendClientId: client.clientId },
        });
      const pass = () =>
        world.prisma.subscription.findUniqueOrThrow({
          where: { id },
          select: { endsOn: true, state: true },
        });
      const before = await pass();
      const plan = await cash(client, '2026-10-01', after(1));
      await createPrismaCourtesyAccess(world.prisma, {
        now: () => after(2),
      }).grant(
        { clientId: client.clientId, endsOn: day('2026-09-30') },
        world.administrator,
        randomUUID(),
      );
      await expect(pass()).resolves.toEqual({
        endsOn: day('2026-09-30'),
        state: 'EXPIRED',
      });
      const { id: gift } = await world.prisma.payment.findFirstOrThrow({
        where: {
          clientId: client.clientId,
          method: 'COURTESY',
          subscription: { id: { not: id } },
        },
      });
      return { pass, before, plan: plan.id, gift };
    };

    it('has its whole term back when the plan is voided first', async () => {
      const { pass, before, plan, gift } = await passThenBoth('Pase uno');
      await voidSale(plan, after(3));
      await expect(pass()).resolves.toMatchObject({ state: 'EXPIRED' });
      await voidSale(gift, after(4));
      await expect(pass()).resolves.toEqual(before);
    });

    it('has its whole term back when the courtesy is voided first', async () => {
      const { pass, before, plan, gift } = await passThenBoth('Pase dos');
      await voidSale(gift, after(3));
      await expect(pass()).resolves.toMatchObject({
        endsOn: day('2026-09-30'),
        state: 'ACTIVE',
      });
      await voidSale(plan, after(4));
      await expect(pass()).resolves.toEqual(before);
    });
  });
});
