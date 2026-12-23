import { clientSubscriptionFreezeReads } from '../../src/booking/client/client-subscription-freeze-reads';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { recordNotification } from '../../src/notifications/prisma-notification-store';
import { createSubscriptionReminderJob } from '../../src/notifications/subscription-reminder-job';
import {
  codeOf,
  startFreezeMovesWorld,
  type FreezeMovesWorld,
} from './freeze-moves-test-support';
import { at, today } from './health-pause-test-support';

// booking ADR-0010 (owner 2026-12-22): she may pause also when she renewed
// early, and what comes after the paused plan follows it.
describe('an approved Freeze moves what comes after the plan', () => {
  let world: FreezeMovesWorld;

  beforeAll(async () => {
    world = await startFreezeMovesWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('moves every later plan once it is approved, not before', async () => {
    const client = await world.newClient('Renovó antes');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    await world.sell(client.clientId, '2026-11-05', '2026-12-04');
    const before = await world.datesOf(client);

    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    await expect(world.datesOf(client)).resolves.toEqual(before);
    await expect(world.review(id)).resolves.toMatchObject({
      planEndsOnAfter: '2026-10-05',
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });

    await world.approve(id);
    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-05',
      '2026-10-06 → 2026-11-04',
      '2026-11-10 → 2026-12-09',
    ]);
    await expect(world.movesOf(id)).resolves.toEqual([5, 5]);
    await expect(world.review(id)).resolves.toMatchObject({
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });

    await expect(codeOf(world.approve(id))).resolves.toBe(
      'freeze_already_decided',
    );
    await expect(world.movesOf(id)).resolves.toEqual([5, 5]);
  });

  it('says nothing about a next plan when there is none', async () => {
    const client = await world.newClient('Sin siguiente');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    expect(await world.review(id)).not.toHaveProperty('nextPlanStartsOn');
    await expect(world.review(id)).resolves.toMatchObject({
      cancelledBookings: [],
    });
    await world.approve(id);
    await expect(world.movesOf(id)).resolves.toEqual([]);
  });

  it('moves also a renewal bought while the request waited', async () => {
    const client = await world.newClient('Compró esperando');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');

    await world.approve(id);

    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-05',
      '2026-10-06 → 2026-11-04',
    ]);
  });

  it('moves a sale nobody confirmed yet, and only once', async () => {
    const client = await world.newClient('Transferencia en revisión');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const confirm = await world.sendTransfer(client);
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    await expect(world.review(id)).resolves.toMatchObject({
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });
    await world.approve(id);
    await expect(confirm(today)).resolves.toBe('2026-10-06');

    const later = await world.newClient('Transferencia después');
    const own = await world.sell(later.clientId, '2026-09-01', '2026-09-30');
    const request = await world.ask(later, own, '2026-09-23', '2026-09-27');
    await world.approve(request.id);
    const confirmLater = await world.sendTransfer(later);
    await expect(confirmLater(today)).resolves.toBe('2026-10-06');
  });

  it('returns the classes the next plan no longer covers', async () => {
    const client = await world.newClient('Reservó en el siguiente');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const early = await world.book(next, '2026-10-03');
    const kept = await world.book(next, '2026-10-08');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');

    const inside = await world.book(plan, '2026-09-24');
    await expect(world.review(id)).resolves.toMatchObject({
      cancelledBookings: [{ bookingId: inside.id }, { bookingId: early.id }],
    });

    await world.approve(id);

    expect(await world.review(id)).not.toHaveProperty('cancelledBookings');
    await expect(
      world.prisma.notification.findFirstOrThrow({
        where: { accountId: client.accountId, type: 'freeze_approved' },
      }),
    ).resolves.toMatchObject({
      message:
        'Del 23 al 27 sep: tu plan ahora vence el 5 oct. Se cancelaron 2 reservas y las clases volvieron a tu plan.',
    });
    await expect(
      world.prisma.booking.findUniqueOrThrow({ where: { id: inside.id } }),
    ).resolves.toMatchObject({ state: 'CANCELLED' });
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
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    const before = await world.datesOf(client);

    await expect(codeOf(world.approve(id))).resolves.toBe(
      'freeze_next_plan_paused',
    );

    await expect(world.datesOf(client)).resolves.toEqual(before);
    await expect(world.review(id)).resolves.toMatchObject({
      state: 'requested',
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
    const { id } = await world.ask(client, plan, '2026-09-22', '2026-09-23');
    await world.approve(id);
    await remind(at('2026-09-24'));
    await expect(reminders()).resolves.toBe(2);
    await expect(confirm(today)).resolves.toBe('2026-09-26');
  });

  it('reminds her again when nothing comes after the plan', async () => {
    const client = await world.newClient('Recordatorio sin siguiente');
    const plan = await world.sell(client.clientId, '2026-08-20', '2026-09-23');
    const remind = async (now: Date) => {
      await createSubscriptionReminderJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
      return world.prisma.notification.count({
        where: { accountId: client.accountId, type: 'subscription_expiring' },
      });
    };
    await expect(remind(today)).resolves.toBe(1);
    const later = new Date(today.getTime() + 60 * 60_000);
    const { id } = await world.ask(
      client,
      plan,
      '2026-09-22',
      '2026-09-23',
      later,
    );
    await world.approve(id, later);
    await expect(remind(at('2026-09-24'))).resolves.toBe(2);
    await expect(remind(at('2026-09-25'))).resolves.toBe(2);
  });

  it('reminds her once when the approval came minutes before', async () => {
    const client = await world.newClient('Recordatorio el mismo día');
    const plan = await world.sell(client.clientId, '2026-08-20', '2026-09-23');
    // Every notice of the day is stamped at nine.
    const nine = new Date('2026-09-21T13:00:00.000Z');
    const after = (minutes: number) =>
      new Date(nine.getTime() + minutes * 60_000);
    const { id } = await world.ask(
      client,
      plan,
      '2026-09-22',
      '2026-09-22',
      after(2),
    );
    await world.approve(id, after(2));
    for (const now of [after(5), after(65)]) {
      await createSubscriptionReminderJob(
        world.prisma,
        () => now,
        recordNotification,
      ).execute();
    }
    await expect(
      world.prisma.notification.count({
        where: { accountId: client.accountId, type: 'subscription_expiring' },
      }),
    ).resolves.toBe(1);
  });

  it('refuses while an Observation holds the plan', async () => {
    const client = await world.newClient('Observada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    await world.prisma.paymentObservation.create({
      data: {
        paymentId: plan.paymentId!,
        reason: 'No llegó',
        observedAt: today,
        observedByAccountId: world.administrator.accountId,
      },
    });

    await expect(codeOf(world.approve(id))).resolves.toBe('freeze_not_allowed');
  });

  it('shows the moved start in the review of its confirmed sale', async () => {
    const client = await world.newClient('Venta confirmada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    const next = await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    await world.approve(id);

    await expect(
      world
        .commands(today)
        .readPaymentReview({ paymentId: next.paymentId! }, world.administrator),
    ).resolves.toMatchObject({ startsOn: '2026-10-06', nextPlan: true });
  });

  it('tells her app where the next plan was and where it is', async () => {
    const client = await world.newClient('Mi plan');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');
    const reads = clientSubscriptionFreezeReads(world.prisma, () => today);
    const queued = () =>
      reads.readQueuedPlanStart(
        client.clientId,
        new Date('2026-09-30T00:00:00.000Z'),
      );
    await expect(queued()).resolves.toEqual({
      startsOn: '2026-10-01',
      followsFreeze: true,
    });
    expect(await reads.readFreeze(plan.id)).not.toHaveProperty(
      'nextPlanStartsOn',
    );
    await world.approve(id);
    await expect(reads.readFreeze(plan.id)).resolves.toMatchObject({
      nextPlanStartsOn: '2026-10-01',
      nextPlanStartsOnAfter: '2026-10-06',
    });
  });

  it('keeps the place of a founder who had renewed', async () => {
    const client = await world.newClient('Fundadora');
    const plan = await world.sell(client.clientId, '2026-08-01', '2026-09-30');
    await world.sell(client.clientId, '2026-10-01', '2026-10-30');
    const place = await world.prisma.founderMembership.create({
      data: { clientId: client.clientId, number: 37, since: at('2026-08-01') },
    });
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-30');
    await world.approve(id);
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
    const { id } = await world.ask(client, plan, '2026-09-23', '2026-09-27');

    const codes = await Promise.all([
      codeOf(world.approve(id)),
      codeOf(world.approve(id)),
    ]);

    expect(codes.sort()).toEqual(['freeze_already_decided', 'resolved']);
    await expect(world.datesOf(client)).resolves.toEqual([
      '2026-09-01 → 2026-10-05',
      '2026-10-06 → 2026-11-04',
    ]);
  });
});
