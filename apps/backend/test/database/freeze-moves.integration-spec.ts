import { createPrismaVoidPayment } from '../../src/booking/payments/prisma-void-payment';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { PaymentRuleError } from '../../src/booking/payments/payment-errors';
import { createFreezeReads } from '../../src/booking/payments/prisma-freeze-reads';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../src/notifications/subscription-reminder-job';
import {
  at,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';

const codeOf = (work: Promise<unknown>): Promise<string> =>
  work.then(
    () => 'resolved',
    (error: unknown) =>
      error instanceof PaymentRuleError ? error.code : String(error),
  );

// booking ADR-0010 (owner 2026-12-22): she may pause also when she renewed
// early, and what comes after the paused plan follows it.
describe('an approved Freeze moves what comes after the plan', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  type Buyer = Awaited<ReturnType<HealthPauseWorld['newClient']>>;
  type Plan = Awaited<ReturnType<HealthPauseWorld['sell']>>;
  const ask = (
    client: Buyer,
    plan: Plan,
    startsOn: string,
    endsOn: string,
    now = today,
  ) =>
    world
      .commands(now)
      .requestFreeze(
        { subscriptionId: plan.id, startsOn, endsOn, reason: 'Viaje' },
        client,
      );
  const approve = (freezeId: string, now = today) =>
    world
      .commands(now)
      .decideFreeze({ freezeId, decision: 'approved' }, world.administrator);
  const datesOf = async (client: Buyer) =>
    (await world.plansOf(client.clientId)).map((plan) => plan.slice(0, 23));
  const movesOf = async (freezeId: string) =>
    (
      await world.prisma.freezeMove.findMany({
        where: { freezeId },
        orderBy: { createdAt: 'asc' },
        select: { days: true },
      })
    ).map((move) => move.days);
  const review = (freezeId: string) =>
    createFreezeReads(world.prisma, () => today).readFreezeReview(
      { freezeId },
      world.coordinator,
    );

  it('moves every later plan once it is approved, not before', async () => {
    const client = await world.newClient('Renovó antes');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    await world.sell(client.clientId, '2026-11-05', '2026-12-04');
    const before = await datesOf(client);

    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');
    await expect(datesOf(client)).resolves.toEqual(before);
    await expect(review(id)).resolves.toMatchObject({
      planEndsOnAfter: '2026-10-05',
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });

    await approve(id);
    await expect(datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-05',
      '2026-10-06 → 2026-11-04',
      '2026-11-10 → 2026-12-09',
    ]);
    await expect(movesOf(id)).resolves.toEqual([5, 5]);
    await expect(review(id)).resolves.toMatchObject({
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });

    await expect(codeOf(approve(id))).resolves.toBe('freeze_already_decided');
    await expect(movesOf(id)).resolves.toEqual([5, 5]);
  });

  it('says nothing about a next plan when there is none', async () => {
    const client = await world.newClient('Sin siguiente');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');
    expect(await review(id)).not.toHaveProperty('nextPlanStartsOn');
    await approve(id);
    await expect(movesOf(id)).resolves.toEqual([]);
  });

  it('moves also a renewal bought while the request waited', async () => {
    const client = await world.newClient('Compró esperando');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');

    await approve(id);

    await expect(datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-05',
      '2026-10-06 → 2026-11-04',
    ]);
  });

  it('moves a sale nobody confirmed yet, and only once', async () => {
    const client = await world.newClient('Transferencia en revisión');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const confirm = await world.sendTransfer(client);
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');
    await expect(review(id)).resolves.toMatchObject({
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });
    await approve(id);
    await expect(confirm(today)).resolves.toBe('2026-10-06');

    const later = await world.newClient('Transferencia después');
    const own = await world.sell(later.clientId, '2026-09-01', '2026-09-30');
    const request = await ask(later, own, '2026-09-23', '2026-09-27');
    await approve(request.id);
    const confirmLater = await world.sendTransfer(later);
    await expect(confirmLater(today)).resolves.toBe('2026-10-06');
  });

  it('returns the classes the next plan no longer covers', async () => {
    const client = await world.newClient('Reservó en el siguiente');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const early = await world.book(next, '2026-10-03');
    const kept = await world.book(next, '2026-10-08');
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');

    await approve(id);

    const stateOf = async (bookingId: string) =>
      (
        await world.prisma.booking.findUniqueOrThrow({
          where: { id: bookingId },
        })
      ).state;
    await expect(stateOf(early.id)).resolves.toBe('CANCELLED');
    await expect(stateOf(kept.id)).resolves.toBe('BOOKED');
    await expect(
      world.prisma.subscription.findUniqueOrThrow({ where: { id: next.id } }),
    ).resolves.toMatchObject({ remainingClassAllowance: 6 });
  });

  it('refuses when the next plan has a pause of its own', async () => {
    const client = await world.newClient('Siguiente en pausa');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    await world.freeze(next, 'APPROVED', '2026-10-02', '2026-10-04');
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');
    const before = await datesOf(client);

    await expect(codeOf(approve(id))).resolves.toBe('freeze_next_plan_paused');

    await expect(datesOf(client)).resolves.toEqual(before);
    await expect(review(id)).resolves.toMatchObject({ state: 'requested' });
  });

  describe('and a health pause that takes it away', () => {
    const paused = async (name: string) => {
      const client = await world.newClient(name);
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-09-30',
      );
      await world.sell(client.clientId, '2026-10-01', '2026-10-30');
      const { id } = await ask(client, plan, '2026-09-23', '2026-09-29');
      const confirm = async () => {
        await approve(id);
        return datesOf(client);
      };
      return { client, plan, confirm };
    };

    it('brings the next plan back by the days that no longer count', async () => {
      const { client, confirm } = await paused('De viaje a enferma');
      const frozen = await confirm();
      expect(frozen).toEqual([
        '2026-09-01 → 2026-10-07',
        '2026-10-08 → 2026-11-06',
      ]);

      // Three days for her health instead of the seven she had.
      const { id } = await world.grant(
        client.clientId,
        '2026-09-23',
        '2026-09-25',
      );
      await expect(datesOf(client)).resolves.toEqual([
        '2026-09-01 → 2026-10-03',
        '2026-10-04 → 2026-11-02',
      ]);

      // Taken off, the seven days come back.
      await world.pauses().end({ id, version: 1 }, world.administrator);
      await expect(datesOf(client)).resolves.toEqual(frozen);
    });

    it('leaves it where it was sold when the pause does not come back', async () => {
      const { client, plan, confirm } = await paused('No vuelve');
      await confirm();
      const { id } = await world.grant(
        client.clientId,
        '2026-09-23',
        '2026-09-25',
      );
      // She books on a day the Freeze had: it cannot be restored.
      await world.book(plan, '2026-09-28');

      await world.pauses().end({ id, version: 1 }, world.administrator);

      await expect(datesOf(client)).resolves.toEqual([
        '2026-09-01 → 2026-09-30',
        '2026-10-01 → 2026-10-30',
      ]);
    });

    it('brings back a sale still to confirm the same way', async () => {
      const client = await world.newClient('Venta y salud');
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-09-30',
      );
      const confirm = await world.sendTransfer(
        client,
        new Date(today.getTime() - 60_000),
      );
      const { id } = await ask(client, plan, '2026-09-23', '2026-09-29');
      await approve(id);
      await world.grant(client.clientId, '2026-09-23', '2026-09-25');

      await expect(confirm(today)).resolves.toBe('2026-10-04');
    });

    it('brings it back by the days a pause cut short', async () => {
      const client = await world.newClient('Cortada');
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-09-30',
      );
      await world.sell(client.clientId, '2026-10-01', '2026-10-30');
      const { id } = await ask(client, plan, '2026-09-22', '2026-09-28');
      await approve(id);

      // The Freeze keeps its first two days; the pause gives two more.
      await world.grant(client.clientId, '2026-09-24', '2026-09-25', {
        now: at('2026-09-23'),
      });
      await expect(datesOf(client)).resolves.toEqual([
        '2026-09-01 → 2026-10-04',
        '2026-10-05 → 2026-11-03',
      ]);
    });

    it('leaves nothing moved when the paused sale is voided', async () => {
      const { client, plan, confirm } = await paused('Venta anulada');
      await confirm();
      await world.grant(client.clientId, '2026-09-23', '2026-09-25');

      await createPrismaVoidPayment(world.prisma).voidPayment({
        paymentId: plan.paymentId!,
        reason: 'Error',
        actor: {
          accountId: world.administrator.accountId,
          role: 'ADMINISTRATOR',
          impersonationId: null,
        },
        now: today,
      });

      expect((await datesOf(client))[1]).toBe('2026-10-01 → 2026-10-30');
    });

    it('leaves in place a next plan an older approval never moved', async () => {
      const client = await world.newClient('Aprobada antes');
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-10-07',
      );
      await world.sell(client.clientId, '2026-10-10', '2026-11-08');
      await world.freeze(plan, 'APPROVED', '2026-09-23', '2026-09-29');

      await world.grant(client.clientId, '2026-09-23', '2026-09-25');

      await expect(datesOf(client)).resolves.toEqual([
        '2026-09-01 → 2026-10-03',
        '2026-10-10 → 2026-11-08',
      ]);
    });
  });

  it('reminds her again of the plan it moved', async () => {
    const client = await world.newClient('Recordatorio');
    const plan = await world.sell(client.clientId, '2026-08-20', '2026-09-23');
    const confirm = await world.sendTransfer(client);
    const remind = (now: Date) =>
      createSubscriptionReminderJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
    const reminders = () =>
      world.prisma.notification.count({
        where: { accountId: client.accountId, type: 'subscription_expiring' },
      });
    await remind(today);
    await expect(reminders()).resolves.toBe(1);
    const { id } = await ask(client, plan, '2026-09-22', '2026-09-23');
    await approve(id);
    await remind(at('2026-09-24'));
    await expect(reminders()).resolves.toBe(2);
    await expect(confirm(today)).resolves.toBe('2026-09-26');
  });

  it('keeps the place of a founder who had renewed', async () => {
    const client = await world.newClient('Fundadora');
    const plan = await world.sell(client.clientId, '2026-08-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const place = await world.prisma.founderMembership.create({
      data: { clientId: client.clientId, number: 37, since: at('2026-08-01') },
    });
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-30');
    await approve(id);
    for (const night of ['2026-10-09', '2026-10-20', '2026-11-07']) {
      await createFounderMembershipJob(
        world.prisma,
        () => at(night),
        recordNotification,
      ).execute();
    }
    await expect(
      world.prisma.founderMembership.findUniqueOrThrow({
        where: { id: place.id },
      }),
    ).resolves.toMatchObject({ status: 'ACTIVE' });
  });

  it('approves two requests at once without moving a plan twice', async () => {
    const client = await world.newClient('Doble toque');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const { id } = await ask(client, plan, '2026-09-23', '2026-09-27');

    const codes = await Promise.all([codeOf(approve(id)), codeOf(approve(id))]);

    expect(codes.sort()).toEqual(['freeze_already_decided', 'resolved']);
    await expect(datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-05',
      '2026-10-06 → 2026-11-04',
    ]);
  });
});
