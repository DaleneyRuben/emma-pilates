import { randomUUID } from 'node:crypto';
import { openGuestPassForVerifiedClient } from '../../src/booking/payments/open-verified-guest-pass';
import { createHostRewardJob } from '../../src/booking/payments/reward-hosts-without-pass';
import { createPrismaPaymentCommands } from '../../src/booking/payments/prisma-payment-commands';
import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import {
  at,
  startHealthPauseWorld,
  type HealthPauseWorld,
} from './health-pause-test-support';

// Audit finding 4-04 (owner, 2026-12-23, booking ADR-0021): the order does
// not matter. Reception charges the friend first, she activates her account
// later, and the host still earns her class, once.
describe('the class of a host whose friend paid before activating', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const invited = async (hostId: string, name = 'Ana Amiga') => {
    const client = await world.newClient(name);
    await world.prisma.clientAcquisition.create({
      data: {
        clientId: client.clientId,
        declaredChannel: 'FRIEND',
        channel: 'FRIEND',
        referralCode: 'RENATA',
        referrerClientId: hostId,
      },
    });
    await world.prisma.account.update({
      where: { id: client.accountId },
      data: { activatedAt: null },
    });
    return client;
  };
  const activate = async (
    client: { clientId: string; accountId: string },
    day: string,
  ) => {
    await world.prisma.account.update({
      where: { id: client.accountId },
      data: { activatedAt: at(day) },
    });
    await world.prisma.$transaction((transaction) =>
      openGuestPassForVerifiedClient(transaction, {
        friendClientId: client.clientId,
        authorAccountId: client.accountId,
        now: at(day),
      }),
    );
  };
  const work = (day: string) =>
    createHostRewardJob(
      world.prisma,
      () => at(day),
      recordNotification,
    ).execute();
  /** The Plans that hold a class the host won. */
  const prizes = async (clientId: string) =>
    (
      await world.prisma.allowanceAdjustment.findMany({
        where: { clientId, reason: 'INVITE_CONVERTED', deletedAt: null },
        select: { subscriptionId: true },
      })
    ).map(({ subscriptionId }) => subscriptionId);
  const notices = async (accountId: string) =>
    (
      await world.prisma.notification.findMany({
        where: { accountId, type: 'guest_pass_reward' },
        select: { message: true },
      })
    ).map(({ message }) => message);
  /** Reception sells the friend a Plan that day. */
  const buys = (clientId: string, day: string) =>
    world.sell(clientId, day, '2026-11-20');
  const payEvaluation = async (clientId: string) => {
    const plan = await world.prisma.plan.findFirstOrThrow();
    await world.prisma.payment.create({
      data: {
        clientId,
        planId: plan.id,
        kind: 'EVALUATION',
        method: 'TRANSFER',
        state: 'CONFIRMED',
        planNameSnapshot: 'Evaluación',
        durationDaysSnapshot: 30,
        classAllowanceSnapshot: 1,
        planPriceCentavos: 7_000,
        creditAppliedCentavos: 0,
        amountDueCentavos: 7_000,
        startsOn: new Date('2026-09-21'),
        submittedByAccountId: world.administrator.accountId,
        submittedAt: at('2026-09-21'),
        decidedByAccountId: world.administrator.accountId,
        decidedAt: at('2026-09-21'),
      },
    });
  };
  const voidSale = (paymentId: string, day: string) =>
    createPrismaVoidPayment(world.prisma).voidPayment({
      paymentId,
      reason: 'Error',
      actor: {
        accountId: world.administrator.accountId,
        role: 'ADMINISTRATOR',
        impersonationId: null,
      },
      now: at(day),
    });

  it('gives it on the plan in force, once, and tells her once', async () => {
    const host = await world.newClient('Renata');
    const plan = await world.sell(host.clientId, '2026-09-10', '2026-10-20');
    const friend = await invited(host.clientId);
    await buys(friend.clientId, '2026-09-21');
    await work('2026-09-21');
    await expect(prizes(host.clientId)).resolves.toEqual([]);

    await activate(friend, '2026-09-22');
    await work('2026-09-22');
    await work('2026-09-23');

    await expect(prizes(host.clientId)).resolves.toEqual([plan.id]);
    await expect(notices(host.accountId)).resolves.toEqual([
      'Ya está en tu plan, por invitar a una amiga.',
    ]);
    await expect(
      world.prisma.guestPass.count({
        where: { friendClientId: friend.clientId },
      }),
    ).resolves.toBe(0);
  });

  // She bought, then activated: her next payment may give it, and so may the
  // hourly work.
  it('gives it once when the work runs together with a payment', async () => {
    const branch = await world.prisma.branch.findFirstOrThrow();
    const sold = await world.prisma.plan.findFirstOrThrow({
      where: { name: 'Paquete de 8 clases' },
    });
    for (let round = 0; round < 6; round += 1) {
      const host = await world.newClient(`Renata ${round}`);
      const plan = await world.sell(host.clientId, '2026-09-10', '2026-10-20');
      const friend = await invited(host.clientId, `Ana ${round}`);
      await world.sell(friend.clientId, '2026-09-01', '2026-09-19');
      await activate(friend, '2026-09-20');
      const pay = () =>
        createPrismaPaymentCommands(world.prisma, {
          now: () => at('2026-09-21'),
        }).recordCashPayment(
          { clientId: friend.clientId, planId: sold.id, branchId: branch.id },
          world.administrator,
          randomUUID(),
        );

      const [paid] = await Promise.allSettled([
        pay(),
        work('2026-09-21'),
        work('2026-09-21'),
        work('2026-09-21'),
      ]);
      expect(paid.status).toBe('fulfilled');

      await expect(prizes(host.clientId)).resolves.toEqual([plan.id]);
      await expect(notices(host.accountId)).resolves.toHaveLength(1);
    }
  });

  it('gives it on a plan that has not started', async () => {
    const host = await world.newClient('Renata');
    const plan = await world.sell(host.clientId, '2026-10-05', '2026-11-04');
    await world.prisma.subscription.update({
      where: { id: plan.id },
      data: { activatedAt: at('2026-09-15') },
    });
    const friend = await invited(host.clientId);
    await buys(friend.clientId, '2026-09-21');
    await activate(friend, '2026-09-22');
    await work('2026-09-22');
    await expect(prizes(host.clientId)).resolves.toEqual([plan.id]);
  });

  it('owes it to her next plan when hers ended before the friend activated', async () => {
    const host = await world.newClient('Renata');
    await world.sell(host.clientId, '2026-09-01', '2026-09-22');
    const friend = await invited(host.clientId);
    await buys(friend.clientId, '2026-09-21');
    await activate(friend, '2026-09-24');
    await work('2026-09-24');
    await expect(prizes(host.clientId)).resolves.toEqual([]);
    await expect(notices(host.accountId)).resolves.toEqual([
      'La sumaremos a tu próximo plan, por invitar a una amiga.',
    ]);

    const next = await world.sell(host.clientId, '2026-09-28', '2026-10-27');
    await work('2026-09-28');
    await expect(prizes(host.clientId)).resolves.toEqual([next.id]);
    await expect(notices(host.accountId)).resolves.toHaveLength(1);
  });

  it('gives it when the host paid her plan after her friend activated', async () => {
    const host = await world.newClient('Renata');
    const friend = await invited(host.clientId);
    await activate(friend, '2026-09-21');
    const plan = await world.sell(host.clientId, '2026-09-22', '2026-10-20');
    await work('2026-09-22');
    await expect(prizes(host.clientId)).resolves.toEqual([]);

    await buys(friend.clientId, '2026-09-23');
    await work('2026-09-23');
    await work('2026-09-24');
    await expect(prizes(host.clientId)).resolves.toEqual([plan.id]);
    await expect(
      world.prisma.guestPass.count({
        where: { friendClientId: friend.clientId },
      }),
    ).resolves.toBe(0);
  });

  it('gives it when the first purchase of her friend was voided', async () => {
    const host = await world.newClient('Renata');
    const friend = await invited(host.clientId);
    await activate(friend, '2026-09-18');
    const first = await buys(friend.clientId, '2026-09-19');
    await voidSale(first.paymentId!, '2026-09-19');
    const plan = await world.sell(host.clientId, '2026-09-20', '2026-10-20');
    await buys(friend.clientId, '2026-09-21');
    await work('2026-09-21');
    await expect(prizes(host.clientId)).resolves.toEqual([plan.id]);
  });

  it('keeps it for the first plan of a host who had paid for none by then', async () => {
    const host = await world.newClient('Renata');
    const friend = await invited(host.clientId);
    await buys(friend.clientId, '2026-09-21');
    await activate(friend, '2026-09-22');
    const plan = await world.sell(host.clientId, '2026-09-23', '2026-10-20');
    await work('2026-09-24');
    await expect(prizes(host.clientId)).resolves.toEqual([plan.id]);
  });

  it('takes it back with a voided sale, and gives it again with the next one', async () => {
    const host = await world.newClient('Renata');
    await world.sell(host.clientId, '2026-09-10', '2026-10-20');
    const friend = await invited(host.clientId);
    const sold = await buys(friend.clientId, '2026-09-21');
    await activate(friend, '2026-09-22');
    await work('2026-09-22');

    await voidSale(sold.paymentId!, '2026-09-23');
    await work('2026-09-23');
    await expect(prizes(host.clientId)).resolves.toEqual([]);

    await buys(friend.clientId, '2026-09-24');
    await work('2026-09-24');
    await expect(prizes(host.clientId)).resolves.toHaveLength(1);
  });

  // An Evaluation is not the plan her host is thanked for.
  it('does not give it back for an evaluation once the sale is voided', async () => {
    const host = await world.newClient('Renata');
    await world.sell(host.clientId, '2026-09-10', '2026-10-20');
    const friend = await invited(host.clientId);
    const { paymentId } = await buys(friend.clientId, '2026-09-21');
    await activate(friend, '2026-09-22');
    await work('2026-09-22');
    await payEvaluation(friend.clientId);
    await voidSale(paymentId!, '2026-09-23');
    await work('2026-09-23');
    await expect(prizes(host.clientId)).resolves.toEqual([]);
  });

  it('wins it for each friend and leaves the free class of the month', async () => {
    const host = await world.newClient('Renata');
    await world.sell(host.clientId, '2026-09-10', '2026-10-20');
    const [first, second, third] = [
      await invited(host.clientId, 'Primera'),
      await invited(host.clientId, 'Segunda'),
      await invited(host.clientId, 'Tercera'),
    ];
    await buys(first.clientId, '2026-09-21');
    await buys(second.clientId, '2026-09-21');
    await activate(first, '2026-09-22');
    await activate(second, '2026-09-23');
    await activate(third, '2026-09-24');
    await work('2026-09-24');

    await expect(prizes(host.clientId)).resolves.toHaveLength(2);
    await expect(
      world.prisma.guestPass.findMany({
        where: { hostClientId: host.clientId },
        select: { friendClientId: true },
      }),
    ).resolves.toEqual([{ friendClientId: third.clientId }]);
  });
});
