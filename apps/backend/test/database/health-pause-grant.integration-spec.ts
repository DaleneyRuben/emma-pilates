import { randomUUID } from 'node:crypto';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { openGuestPass } from '../../src/booking/payments/open-guest-pass';
import {
  at,
  dates,
  day,
  pauseCodeOf,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';

describe('granting a health pause', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('starts in the past and gives back every class she could not take', async () => {
    const client = await world.newClient('Valeria Rojas');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-09-30',
      2,
    );
    await world.book(plan, '2026-09-08', { attendance: 'ATTENDED' });
    await world.book(plan, '2026-09-11', { attendance: 'NO_SHOW' });
    await world.book(plan, '2026-09-14');
    // Cancelled one hour before (at midnight): spent. Cancelled the day before: returned.
    await world.book(plan, '2026-09-16', {
      cancelledAt: new Date('2026-09-16T03:00:00.000Z'),
    });
    await world.book(plan, '2026-09-17', { cancelledAt: at('2026-09-15') });
    const inside = await world.book(plan, '2026-09-23');
    const after = await world.book(plan, '2026-10-12');

    const { id } = await world.grant(
      client.clientId,
      '2026-09-10',
      '2026-10-05',
      { note: ' Operación de rodilla ' },
    );

    // 26 days, and four classes.
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-26, 6, ACTIVE',
    ]);
    const pause = await world.prisma.healthPause.findUniqueOrThrow({
      where: { id },
      include: { returnedClasses: true, changes: true },
    });
    expect(pause.note).toBe('Operación de rodilla');
    expect(pause.returnedClasses.map((item) => item.cause).sort()).toEqual([
      'cancelled',
      'late_cancellation',
      'missed',
      'missed',
    ]);
    expect(pause.changes).toEqual([
      expect.objectContaining({
        kind: 'granted',
        planEndsOnBefore: day('2026-09-30'),
        planEndsOnAfter: day('2026-10-26'),
        changedByAccountId: world.administrator.accountId,
      }),
    ]);
    const bookings = await world.prisma.booking.findMany({
      where: { id: { in: [inside.id, after.id] } },
      orderBy: { state: 'asc' },
      select: { id: true, state: true },
    });
    expect(bookings).toEqual([
      { id: after.id, state: 'BOOKED' },
      { id: inside.id, state: 'CANCELLED' },
    ]);
    // The absence stays on record; only the class came back.
    await expect(
      world.prisma.attendanceRecord.count({
        where: { outcome: 'NO_SHOW', booking: { clientId: client.clientId } },
      }),
    ).resolves.toBe(1);
    const records = await world.prisma.auditRecord.findMany({
      where: { targetId: id },
    });
    expect(records).toHaveLength(1);
    expect(JSON.stringify(records)).not.toContain('rodilla');
  });

  it('brings back an expired plan', async () => {
    const client = await world.newClient('Vencida');
    const plan = await world.sell(client.clientId, '2026-08-01', '2026-09-10');
    await world.prisma.subscription.update({
      where: { id: plan.id },
      data: { state: 'EXPIRED', expiredAt: at('2026-09-11') },
    });

    await world.grant(client.clientId, '2026-08-29', '2026-10-07');

    // Case 5: 40 days, and the 13 she had left after the pause.
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-08-01 → 2026-10-20, 5, ACTIVE',
    ]);
  });

  it('moves a next plan she has not used, and cancels what it leaves out', async () => {
    const client = await world.newClient('Renovada');
    const old = await world.sell(client.clientId, '2026-08-01', '2026-09-10');
    await world.prisma.subscription.update({
      where: { id: old.id },
      data: { state: 'EXPIRED', expiredAt: at('2026-09-11') },
    });
    const next = await world.sell(client.clientId, '2026-09-11', '2026-10-10');
    await world.book(next, '2026-10-08');

    await world.grant(client.clientId, '2026-08-29', '2026-10-07');

    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-08-01 → 2026-10-20, 5, ACTIVE',
      '2026-10-21 → 2026-11-19, 6, ACTIVE',
    ]);
  });

  it('refuses with a payment under observation, no class left, or no permission', async () => {
    const observed = await world.newClient('Observada');
    const held = await world.sell(
      observed.clientId,
      '2026-09-01',
      '2026-10-30',
    );
    await world.prisma.paymentObservation.create({
      data: {
        paymentId: held.paymentId!,
        observedByAccountId: world.administrator.accountId,
        observedAt: at('2026-09-05'),
        reason: 'No llegó',
      },
    });
    const spent = await world.newClient('Sin clases');
    await world.sell(spent.clientId, '2026-09-01', '2026-10-30', 0);

    await expect(
      pauseCodeOf(world.grant(observed.clientId, '2026-09-21', '2026-10-05')),
    ).resolves.toBe('health_pause_payment_observed');
    await expect(
      pauseCodeOf(world.grant(spent.clientId, '2026-09-21', '2026-10-05')),
    ).resolves.toBe('health_pause_no_classes_left');
    for (const principal of [world.assistant, spent]) {
      await expect(
        pauseCodeOf(
          world.pauses().grant(
            {
              clientId: spent.clientId,
              ...dates('2026-09-21', '2026-10-05'),
              note: null,
              requestKey: randomUUID(),
            },
            principal,
          ),
        ),
      ).resolves.toBe('health_pause_access_denied');
    }
    await expect(world.plansOf(observed.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-30, 5, ACTIVE',
    ]);
  });

  it('withdraws, removes or shortens the normal pause it meets', async () => {
    const outcomes: Record<string, unknown> = {};
    for (const [name, state, from, to] of [
      ['requested', 'REQUESTED', '2026-10-20', '2026-10-26'],
      ['approved', 'APPROVED', '2026-10-01', '2026-10-07'],
      ['running', 'APPROVED', '2026-09-15', '2026-09-29'],
      ['apart', 'APPROVED', '2026-10-20', '2026-10-26'],
    ] as const) {
      const client = await world.newClient(name);
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-11-29',
      );
      const freeze = await world.freeze(plan, state, from, to);
      await world.grant(client.clientId, '2026-09-20', '2026-10-09');
      const stored = await world.prisma.freeze.findUniqueOrThrow({
        where: { id: freeze.id },
      });
      outcomes[name] = [
        stored.state,
        stored.endsOn.toISOString().slice(0, 10),
        (await world.plansOf(client.clientId))[0].slice(13, 23),
      ];
    }

    // Twenty days: all of them, less seven, less ten, all of them.
    expect(outcomes).toEqual({
      requested: ['WITHDRAWN', '2026-10-26', '2026-12-19'],
      approved: ['WITHDRAWN', '2026-10-07', '2026-12-12'],
      running: ['APPROVED', '2026-09-19', '2026-12-09'],
      apart: ['APPROVED', '2026-10-26', '2026-12-19'],
    });
  });

  it('answers a repeated request with the same pause and moves nothing', async () => {
    const client = await world.newClient('Repetida');
    await world.sell(client.clientId, '2026-09-01', '2026-10-30');
    const key = randomUUID();
    const grant = (until: string) =>
      world.grant(client.clientId, '2026-09-21', until, { key });

    const first = await grant('2026-09-30');
    const after = await world.plansOf(client.clientId);

    await expect(grant('2026-09-30')).resolves.toEqual(first);
    await expect(pauseCodeOf(grant('2026-10-01'))).resolves.toBe(
      'idempotency_key_reused',
    );
    await expect(world.plansOf(client.clientId)).resolves.toEqual(after);
    await expect(world.noticesOf(client.accountId)).resolves.toHaveLength(1);
  });

  it('lets one through when two people grant at once', async () => {
    const client = await world.newClient('A la vez');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-30');
    await world.book(plan, '2026-09-15', { attendance: 'NO_SHOW' });
    await world.book(plan, '2026-09-25');

    const results = await Promise.all(
      [world.administrator, world.coordinator].map((principal) =>
        pauseCodeOf(
          world.pauses().grant(
            {
              clientId: client.clientId,
              ...dates('2026-09-10', '2026-09-30'),
              note: null,
              requestKey: randomUUID(),
            },
            principal,
          ),
        ),
      ),
    );

    expect(results.sort()).toEqual(['health_pause_overlaps', 'resolved']);
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-11-20, 7, ACTIVE',
    ]);
  });

  it('keeps her from booking inside it, and frees the seat she had', async () => {
    const client = await world.newClient('En pausa');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-30');
    const waiting = await world.newClient('En espera');
    await world.sell(waiting.clientId, '2026-09-01', '2026-10-30');
    const { id: sessionId } = await world.session('2026-09-25', 1);
    await world.book(plan, '2026-09-25', { sessionId });
    await world.prisma.waitlistEntry.create({
      data: {
        sessionId,
        clientId: waiting.clientId,
        joinedByAccountId: waiting.accountId,
        joinedAt: at('2026-09-20'),
      },
    });

    await world.grant(client.clientId, '2026-09-21', '2026-09-26');

    await expect(
      world.prisma.booking.findFirst({
        where: { sessionId, state: 'BOOKED' },
        select: { clientId: true },
      }),
    ).resolves.toEqual({ clientId: waiting.clientId });
    const bookings = new PrismaBookingCommands(world.prisma, () => today);
    const paused = await world.session('2026-09-26');
    const back = await world.session('2026-09-27');
    await expect(
      bookings.create({ sessionId: paused.id }, client),
    ).rejects.toThrow('Booking is during a Freeze until 2026-09-26');
    await expect(
      bookings.create({ sessionId: back.id }, client),
    ).resolves.toBeDefined();
  });

  it('gives the last seat she frees to a Client with a Plan, not to the guest before her', async () => {
    const client = await world.newClient('En pausa con invitada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-30');
    const guest = await world.newClient('Invitada en espera');
    await world.prisma.$transaction((transaction) =>
      openGuestPass(transaction, {
        hostClientId: client.clientId,
        friendClientId: guest.clientId,
        authorAccountId: client.accountId,
        now: today,
      }),
    );
    const waiting = await world.newClient('Con plan en espera');
    await world.sell(waiting.clientId, '2026-09-01', '2026-10-30');
    const { id: sessionId } = await world.session('2026-09-25', 1);
    await world.book(plan, '2026-09-25', { sessionId });
    for (const [person, joinedAt] of [
      [guest, at('2026-09-19')],
      [waiting, at('2026-09-20')],
    ] as const) {
      await world.prisma.waitlistEntry.create({
        data: {
          sessionId,
          clientId: person.clientId,
          joinedByAccountId: person.accountId,
          joinedAt,
        },
      });
    }

    await world.grant(client.clientId, '2026-09-21', '2026-09-26');

    await expect(
      world.prisma.booking.findMany({
        where: { sessionId, state: 'BOOKED' },
        select: { clientId: true },
      }),
    ).resolves.toEqual([{ clientId: waiting.clientId }]);
    await expect(
      world.prisma.waitlistEntry.findMany({
        where: { sessionId, closedAt: null },
        select: { clientId: true },
      }),
    ).resolves.toEqual([{ clientId: guest.clientId }]);
  });

  it('tells her without the reason, and the Administrators when a Coordinator does it', async () => {
    const client = await world.newClient('Lucía Paz');
    await world.sell(client.clientId, '2026-09-01', '2026-10-30');

    await world.pauses().grant(
      {
        clientId: client.clientId,
        ...dates('2026-09-21', '2026-10-06'),
        note: 'Embarazo de riesgo',
        requestKey: randomUUID(),
      },
      world.coordinator,
    );

    await expect(world.noticesOf(client.accountId)).resolves.toEqual([
      'Tu plan está en pausa hasta el 6 oct.',
    ]);
    const told = await world.noticesOf(world.administrator.accountId);
    // Another case tells her at the same moment, so the order is not fixed.
    expect(told).toContainEqual(
      expect.stringMatching(
        /^\S+ puso en pausa el plan de Lucía hasta el 6 oct\.$/,
      ),
    );
    const everything = JSON.stringify(
      await world.prisma.notification.findMany(),
    );
    expect(everything).not.toMatch(/salud|health|Embarazo/i);
  });
});
