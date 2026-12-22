import {
  at,
  dates,
  day,
  pauseCodeOf,
  startHealthPauseWorld,
  type HealthPauseWorld,
} from './health-pause-test-support';

describe('what a health pause says before it is granted', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const reasons = (lines: readonly { reason: string }[]) =>
    lines.map((line) => line.reason);

  it('lists everything it will do, and writes nothing', async () => {
    const client = await world.newClient('Vista previa');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-11-29',
      4,
    );
    await world.sell(client.clientId, '2026-11-30', '2026-12-29');
    await world.book(plan, '2026-09-11', { attendance: 'NO_SHOW' });
    await world.book(plan, '2026-09-14');
    await world.book(plan, '2026-09-16', {
      cancelledAt: new Date('2026-09-16T03:00:00.000Z'),
    });
    await world.book(plan, '2026-09-23');
    await world.freeze(plan, 'APPROVED', '2026-10-01', '2026-10-07');
    const waiting = await world.session('2026-09-24');
    await world.prisma.waitlistEntry.create({
      data: {
        sessionId: waiting.id,
        clientId: client.clientId,
        joinedByAccountId: client.accountId,
        joinedAt: at('2026-09-10'),
      },
    });
    const before = await world.plansOf(client.clientId);

    const preview = await world.pauses().previewGrant(
      {
        clientId: client.clientId,
        ...dates('2026-09-10', '2026-10-09'),
      },
      world.coordinator,
    );

    expect(preview).toMatchObject({
      action: 'grant',
      days: 30,
      canBookFrom: day('2026-10-10'),
      plan: { endsOn: day('2026-11-29'), endsOnAfter: day('2026-12-22') },
      nextPlans: [
        {
          pending: false,
          startsOn: day('2026-11-30'),
          startsOnAfter: day('2026-12-23'),
        },
      ],
      freezes: [
        {
          effect: 'removed',
          startsOn: day('2026-10-01'),
          endsOn: day('2026-10-07'),
          endsOnAfter: null,
        },
      ],
      countedAgain: [],
      notifiesClient: true,
    });
    expect(reasons(preview.returnedClasses)).toEqual([
      'no_show',
      'unmarked',
      'late_cancellation',
    ]);
    expect(reasons(preview.cancelledBookings)).toEqual(['cancelled']);
    expect(preview.waitlists).toHaveLength(1);
    await expect(world.plansOf(client.clientId)).resolves.toEqual(before);

    // And it is what then happens.
    await world.grant(client.clientId, '2026-09-10', '2026-10-09');
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-12-22, 8, ACTIVE',
      '2026-12-23 → 2027-01-21, 5, ACTIVE',
    ]);
  });

  it('says what changing, ending and removing would do', async () => {
    const client = await world.newClient('Cambios');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.book(plan, '2026-09-11', { attendance: 'NO_SHOW' });
    await world.book(plan, '2026-09-23');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-10',
      '2026-09-30',
    );

    const change = await world
      .pauses()
      .previewChange(
        { id, ...dates('2026-09-15', '2026-09-30') },
        world.administrator,
      );
    expect(change).toMatchObject({
      action: 'change',
      plan: { endsOn: day('2026-10-31'), endsOnAfter: day('2026-10-26') },
      cancelledBookings: [],
      returnedClasses: [],
      notifiesClient: true,
    });
    expect(reasons(change.countedAgain)).toEqual(['no_show']);

    await expect(
      world.pauses().previewEnd({ id }, world.administrator),
    ).resolves.toMatchObject({
      action: 'end',
      endsOn: day('2026-09-20'),
      canBookFrom: day('2026-09-21'),
      plan: { endsOn: day('2026-10-31'), endsOnAfter: day('2026-10-21') },
    });

    const later = await world.newClient('Más adelante');
    const second = await world.sell(later.clientId, '2026-09-01', '2026-11-29');
    await world.freeze(second, 'APPROVED', '2026-10-05', '2026-10-11');
    const scheduled = await world.grant(
      later.clientId,
      '2026-10-01',
      '2026-10-20',
    );
    await expect(
      world.pauses().previewEnd({ id: scheduled.id }, world.administrator),
    ).resolves.toMatchObject({
      action: 'remove',
      plan: { endsOn: day('2026-12-12'), endsOnAfter: day('2026-11-29') },
      freezes: [{ effect: 'restored', endsOnAfter: day('2026-10-11') }],
    });
  });

  it('names the class she came to', async () => {
    const client = await world.newClient('Vino');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.book(plan, '2026-09-15', { attendance: 'ATTENDED' });

    await expect(
      world.pauses().previewGrant(
        {
          clientId: client.clientId,
          ...dates('2026-09-10', '2026-09-30'),
        },
        world.administrator,
      ),
    ).rejects.toThrow('Vino a clase el mar 15 sep. Elige otro primer día.');
  });

  it('shows her pauses, their history, and what blocks a new one', async () => {
    const client = await world.newClient('Ficha');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.book(plan, '2026-09-08', { attendance: 'ATTENDED' });
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
      { note: 'Reposo' },
    );
    await world
      .pauses()
      .change(
        { id, version: 1, ...dates('2026-09-21', '2026-10-02') },
        world.coordinator,
      );
    const list = (principal = world.administrator) =>
      world.pauses().list({ clientId: client.clientId }, principal);

    await expect(list()).resolves.toMatchObject({
      blocker: null,
      observedPaymentId: null,
      lastAttendedOn: day('2026-09-08'),
      pauses: [
        {
          id,
          version: 2,
          state: 'active',
          note: 'Reposo',
          planEndsOnBefore: day('2026-10-10'),
          planEndsOn: day('2026-10-22'),
          changes: [
            { kind: 'granted', changedByName: 'Paola Mendoza' },
            { kind: 'changed', changedByName: 'Carolina Rivas' },
          ],
        },
      ],
    });

    await world.prisma.paymentObservation.create({
      data: {
        paymentId: plan.paymentId!,
        observedByAccountId: world.administrator.accountId,
        observedAt: at('2026-09-20'),
        reason: 'No llegó',
      },
    });
    await expect(list()).resolves.toMatchObject({
      blocker: 'health_pause_payment_observed',
      observedPaymentId: plan.paymentId,
    });
    await expect(list(world.coordinator)).resolves.toMatchObject({
      blocker: 'health_pause_payment_observed',
      observedPaymentId: null,
    });
  });

  it('keeps reception, the Trainer and the Client out of all of it', async () => {
    const client = await world.newClient('Privada');
    await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
    );
    const pauses = world.pauses();

    for (const principal of [world.assistant, client]) {
      const refused = await Promise.all(
        [
          pauses.list({ clientId: client.clientId }, principal),
          pauses.previewGrant(
            {
              clientId: client.clientId,
              ...dates('2026-10-01', '2026-10-02'),
            },
            principal,
          ),
          pauses.previewChange(
            { id, ...dates('2026-09-21', '2026-10-02') },
            principal,
          ),
          pauses.previewEnd({ id }, principal),
          pauses.change(
            { id, version: 1, ...dates('2026-09-21', '2026-10-02') },
            principal,
          ),
          pauses.end({ id, version: 1 }, principal),
        ].map(pauseCodeOf),
      );
      expect(new Set(refused)).toEqual(new Set(['health_pause_access_denied']));
    }
  });

  it.each(['change', 'end'] as const)(
    'names what a pause made shorter leaves outside her plan: %s',
    async (how) => {
      const client = await world.newClient(`Vuelve antes ${how}`);
      const plan = await world.sell(
        client.clientId,
        '2026-09-01',
        '2026-09-30',
      );
      const next = await world.sell(
        client.clientId,
        '2026-10-05',
        '2026-11-03',
      );
      const { id } = await world.grant(
        client.clientId,
        '2026-09-11',
        '2026-09-30',
      );
      // Paused twenty days: the plan ends on October 20, the next one starts
      // on the 25th. Back after ten, it ends on the 10th.
      const lost = await world.book(plan, '2026-10-18');

      const preview =
        how === 'end'
          ? await world.pauses().previewEnd({ id }, world.coordinator)
          : await world
              .pauses()
              .previewChange(
                { id, ...dates('2026-09-11', '2026-09-20') },
                world.coordinator,
              );

      expect(preview).toMatchObject({
        action: how,
        plan: { endsOn: day('2026-10-20'), endsOnAfter: day('2026-10-10') },
        nextPlans: [
          {
            pending: false,
            startsOn: day('2026-10-25'),
            startsOnAfter: day('2026-10-15'),
          },
        ],
        cancelledBookings: [{ bookingId: lost.id, reason: 'cancelled' }],
      });

      await (how === 'end'
        ? world.pauses().end({ id, version: 1 }, world.coordinator)
        : world
            .pauses()
            .change(
              { id, version: 1, ...dates('2026-09-11', '2026-09-20') },
              world.coordinator,
            ));
      await expect(
        world.prisma.subscription.findMany({
          where: { id: { in: [plan.id, next.id] } },
          orderBy: { startsOn: 'asc' },
          select: { startsOn: true, endsOn: true },
        }),
      ).resolves.toEqual([
        { startsOn: day('2026-09-01'), endsOn: day('2026-10-10') },
        { startsOn: day('2026-10-15'), endsOn: day('2026-11-13') },
      ]);
      await expect(
        world.prisma.booking.findUniqueOrThrow({
          where: { id: lost.id },
          select: { state: true },
        }),
      ).resolves.toEqual({ state: 'CANCELLED' });
    },
  );

  it('counts the bookings it had cancelled that do not come back', async () => {
    const client = await world.newClient('No se repone');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.book(plan, '2026-09-25');
    await world.book(plan, '2026-09-29');
    const grant = await world
      .pauses()
      .previewGrant(
        { clientId: client.clientId, ...dates('2026-09-20', '2026-09-30') },
        world.coordinator,
      );
    expect(grant.cancelledBookings).toHaveLength(2);
    expect(grant.cancelledBookingsNotRestored).toBe(0);
    const { id } = await world.grant(
      client.clientId,
      '2026-09-20',
      '2026-09-30',
    );

    const changeTo = async (endsOn: string) =>
      (
        await world
          .pauses()
          .previewChange(
            { id, ...dates('2026-09-20', endsOn) },
            world.coordinator,
          )
      ).cancelledBookingsNotRestored;
    await expect(changeTo('2026-10-05')).resolves.toBe(0);
    await expect(changeTo('2026-09-27')).resolves.toBe(1);
    await expect(
      world.pauses().previewEnd({ id }, world.coordinator),
    ).resolves.toMatchObject({
      action: 'end',
      cancelledBookingsNotRestored: 2,
    });
    await expect(
      world.pauses(at('2026-09-20')).previewEnd({ id }, world.coordinator),
    ).resolves.toMatchObject({
      action: 'remove',
      cancelledBookingsNotRestored: 2,
    });
  });
});
