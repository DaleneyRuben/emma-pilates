import { randomUUID } from 'node:crypto';
import { createPrismaSchedulePauses } from '../../src/booking/administration/prisma-schedule-pauses';
import { createFounderMembershipJob } from '../../src/booking/payments/founder-membership-job';
import { createFreezeReads } from '../../src/booking/payments/prisma-freeze-reads';
import { createPrismaSessionMaterializer } from '../../src/booking/sessions/prisma-session-materializer';
import { moveSalesToOpening } from '../../src/booking/studio-settings/move-sales-to-opening';
import { createSubscriptionReminderJob } from '../../src/notifications/subscription-reminder-job';
import { isolateStoreReview } from '../../src/database/store-review-isolation';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { at, day, today } from './health-pause-test-support';
import { plan as eightClasses } from './payment-lifecycle-test-support';

// What the independent review found (2026-12-23).
describe('closed days with a pause, a next plan and a new opening', () => {
  let world: CloseDaysWorld;
  const hour = (hours: number) => new Date(today.getTime() + hours * 3_600_000);

  const openOn = (openingDate: string) =>
    isolateStoreReview(world.prisma).$transaction((transaction) =>
      moveSalesToOpening(transaction, {
        previousOpening: '2026-09-28',
        openingDate,
        now: hour(24),
        actor: {
          accountId: world.administrator.accountId,
          staffMemberId: randomUUID(),
          audit: {
            accountId: world.administrator.accountId,
            role: 'ADMINISTRATOR',
            impersonationId: null,
          },
        },
        correlationId: randomUUID(),
      }),
    );

  beforeAll(async () => {
    world = await startCloseDaysWorld();
  });
  afterEach(() => world.forgetClosures());
  afterAll(async () => {
    await world?.stop();
  });

  it('never cuts a plan with classes left when a pause the closure crossed is taken off', async () => {
    const client = await world.newClient('En revisión');
    await world.sell(client.clientId, '2026-09-10', '2026-10-20');
    const confirm = await world.sendTransfer(client);
    const { id } = await world.grant(
      client.clientId,
      '2026-10-02',
      '2026-10-11',
      { now: hour(1) },
    );
    await world.close('2026-10-05', '2026-10-07', { now: hour(2) });
    await world.pauses(hour(3)).end({ id, version: 1 }, world.administrator);
    await confirm(at('2026-09-23'));

    const plans = await world.plansOf(client.clientId);
    expect(plans[0]).toBe('2026-09-10 → 2026-10-23, 5, ACTIVE');
    expect(plans[1]).toMatch(/^2026-10-24 → /);
  });

  it('brings the next plan back to its day when the pause is taken off', async () => {
    const client = await world.newClient('Con próximo plan');
    await world.sell(client.clientId, '2026-09-10', '2026-10-04');
    await world.sell(client.clientId, '2026-10-05', '2026-11-03');
    await world.close('2026-10-06', '2026-10-08');
    const before = await world.termsOf(client.clientId);
    expect(before).toEqual([
      '2026-09-10 → 2026-10-04',
      '2026-10-05 → 2026-11-06',
    ]);
    const { id } = await world.grant(
      client.clientId,
      '2026-09-25',
      '2026-09-29',
    );
    await expect(world.termsOf(client.clientId)).resolves.toEqual([
      '2026-09-10 → 2026-10-12',
      '2026-10-13 → 2026-11-11',
    ]);
    await world.pauses().end({ id, version: 1 }, world.administrator);
    await expect(world.termsOf(client.clientId)).resolves.toEqual(before);
  });

  it('keeps a resumed series off the closed days', async () => {
    const { prisma } = world;
    const row = await prisma.session.findFirstOrThrow({
      where: { branchId: world.branchId },
      select: {
        branchId: true,
        classTypeId: true,
        trainerStaffMemberId: true,
      },
    });
    const { id: sessionScheduleId } = await prisma.sessionSchedule.create({
      data: {
        ...row,
        weekday: 2,
        startsAtLocal: new Date('1970-01-01T02:00:00.000Z'),
        durationMinutes: 30,
        capacity: 6,
        effectiveFrom: day('2026-09-22'),
      },
    });
    const now = () => today;
    await createPrismaSessionMaterializer(prisma, {
      now,
    }).materializeSessions();
    const pauses = createPrismaSchedulePauses(prisma, { now });
    await pauses.pauseSchedule(
      {
        sessionScheduleId,
        pausedFrom: day('2026-09-28'),
        pausedUntil: day('2026-10-12'),
      },
      world.administrator,
    );
    await world.close('2026-10-05', '2026-10-07');
    await pauses.resumeSchedule({ sessionScheduleId }, world.administrator);

    const days = (
      await prisma.session.findMany({
        where: {
          sessionScheduleId,
          state: 'SCHEDULED',
          startsAt: { lt: day('2026-10-14') },
        },
        orderBy: { startsAt: 'asc' },
      })
    ).map(({ startsAt }) => startsAt.toISOString().slice(0, 10));
    expect(days).toEqual(['2026-09-22', '2026-09-29', '2026-10-13']);
  });

  it('says the end a pause still to decide will really give', async () => {
    const client = await world.newClient('Pidió pausa');
    const plan = await world.sell(client.clientId, '2026-09-10', '2026-12-08');
    await world.close('2026-10-05', '2026-10-07');
    const { id } = await world.freeze(
      plan,
      'REQUESTED',
      '2026-10-02',
      '2026-10-11',
    );
    await expect(
      createFreezeReads(world.prisma, () => today).readFreezeReview(
        { freezeId: id },
        world.administrator,
      ),
    ).resolves.toMatchObject({
      planEndsOn: '2026-12-11',
      planEndsOnAfter: '2026-12-18',
    });
  });

  it.each([
    ['2026-10-12', ['2026-10-12 → 2026-11-10', '2026-11-11 → 2026-12-10']],
    ['2026-10-06', ['2026-10-06 → 2026-11-06', '2026-11-07 → 2026-12-06']],
  ])(
    'moves the plans to an opening on %s with their open days',
    async (openingDate, terms) => {
      const client = await world.newClient('Preventa');
      await world.sell(client.clientId, '2026-09-28', '2026-10-27');
      await world.sell(client.clientId, '2026-10-28', '2026-11-26');
      await world.close('2026-10-05', '2026-10-07');
      await expect(world.termsOf(client.clientId)).resolves.toEqual([
        '2026-09-28 → 2026-10-30',
        '2026-10-31 → 2026-11-29',
      ]);
      await openOn(openingDate);
      await expect(world.termsOf(client.clientId)).resolves.toEqual(terms);
    },
  );

  it('moves the plans of a store reviewer too, as with no closed days', async () => {
    await world.close('2026-10-05', '2026-10-07');
    const reviewer = await world.newClient('Revisora');
    await world.sell(reviewer.clientId, '2026-10-08', '2026-10-27');
    await world.sell(reviewer.clientId, '2026-10-28', '2026-11-26');
    await world.prisma.account.updateMany({
      where: { clientId: reviewer.clientId },
      data: { storeReview: true },
    });
    await openOn('2026-10-12');
    const [plans] = await world.prisma.$queryRaw<{ starts: string[] }[]>`
      SELECT array_agg(starts_on::text ORDER BY starts_on) AS starts
        FROM booking.subscriptions
       WHERE client_id = ${reviewer.clientId}::uuid`;
    expect(plans.starts).toEqual(['2026-10-12', '2026-11-01']);
  });

  it('keeps the discount of a next plan paid in advance that two closures moved', async () => {
    const client = await world.newClient('Fundadora con próximo plan');
    await world.sell(client.clientId, '2026-08-24', '2026-09-22');
    const { id } = await world.prisma.founderMembership.create({
      data: {
        clientId: client.clientId,
        number: 901,
        status: 'ACTIVE',
        since: at('2026-08-24'),
      },
    });
    // The 28th day after her end, the last one she may choose.
    await world.commands(today).recordCashPayment(
      {
        clientId: client.clientId,
        planId: eightClasses.id,
        branchId: world.branchId,
        startsOn: '2026-10-20',
      },
      world.assistant,
      randomUUID(),
    );
    await world.close('2026-10-21', '2026-10-21');
    await world.close('2026-09-22', '2026-09-22');
    expect((await world.termsOf(client.clientId))[1]).toMatch(/^2026-10-22 → /);

    await createFounderMembershipJob(world.prisma, () =>
      at('2026-09-22'),
    ).execute();

    await expect(
      world.prisma.founderMembership.findUniqueOrThrow({
        where: { id },
        select: { status: true },
      }),
    ).resolves.toEqual({ status: 'ACTIVE' });
  });

  // Booking ADR-0024: as after a health pause or a Freeze.
  it('reminds a client again, once, when a closure moves the end of the plan', async () => {
    const remind = (now: Date) =>
      createSubscriptionReminderJob(world.prisma, () => now).execute();
    const remindersOf = (accountId: string) =>
      world.prisma.notification.count({
        where: { accountId, type: 'subscription_expiring' },
      });
    const reminded = await world.newClient('Ya avisada');
    await world.sell(reminded.clientId, '2026-08-25', '2026-09-24');
    const waiting = await world.newClient('Sin avisar');
    await world.sell(waiting.clientId, '2026-08-25', '2026-09-26');
    await remind(today);
    await expect(remindersOf(reminded.accountId)).resolves.toBe(1);
    await expect(remindersOf(waiting.accountId)).resolves.toBe(0);

    await world.close('2026-09-22', '2026-09-25', { now: hour(1) });
    expect(await world.termsOf(reminded.clientId)).toEqual([
      '2026-08-25 → 2026-09-28',
    ]);
    await remind(at('2026-09-24'));
    await expect(remindersOf(reminded.accountId)).resolves.toBe(1);
    await remind(at('2026-09-25'));
    await remind(at('2026-09-26'));
    await expect(remindersOf(reminded.accountId)).resolves.toBe(2);

    await remind(at('2026-09-27'));
    await remind(at('2026-09-28'));
    await expect(remindersOf(reminded.accountId)).resolves.toBe(2);
    await expect(remindersOf(waiting.accountId)).resolves.toBe(1);
  });
});
