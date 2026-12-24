import { randomUUID } from 'node:crypto';
import {
  at,
  dates,
  day,
  pauseCodeOf,
  startHealthPauseWorld,
  today,
  type HealthPauseWorld,
} from './health-pause-test-support';

describe('changing and ending a health pause', () => {
  let world: HealthPauseWorld;

  beforeAll(async () => {
    world = await startHealthPauseWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  const change = (
    id: string,
    version: number,
    startsOn: string,
    endsOn: string,
    options: { note?: string | null; now?: Date } = {},
  ) =>
    world
      .pauses(options.now)
      .change(
        { id, version, ...dates(startsOn, endsOn), note: options.note },
        world.administrator,
      );
  const end = (id: string, version: number, now: Date = today) =>
    world.pauses(now).end({ id, version }, world.administrator);

  it('extends, then ends early, and each time moves the plan exactly', async () => {
    const client = await world.newClient('Vuelve antes');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.book(plan, '2026-09-24');
    await world.sell(client.clientId, '2026-10-11', '2026-11-09');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
    );
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-20, 6, ACTIVE',
      '2026-10-21 → 2026-11-19, 5, ACTIVE',
    ]);

    await change(id, 1, '2026-09-21', '2026-10-05');
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-25, 6, ACTIVE',
      '2026-10-26 → 2026-11-24, 5, ACTIVE',
    ]);
    // The same change again, with the version it had read, does nothing.
    await change(id, 1, '2026-09-21', '2026-10-05');
    await expect(
      pauseCodeOf(change(id, 1, '2026-09-21', '2026-10-06')),
    ).resolves.toBe('health_pause_changed');

    // Back on the 26th: five days paused; the class she lost stays returned.
    await end(id, 2, at('2026-09-26'));
    await end(id, 2, at('2026-09-26'));
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-15, 6, ACTIVE',
      '2026-10-16 → 2026-11-14, 5, ACTIVE',
    ]);
    await expect(
      pauseCodeOf(
        change(id, 3, '2026-09-21', '2026-10-06', { now: at('2026-09-27') }),
      ),
    ).resolves.toBe('health_pause_already_ended');
    await expect(world.noticesOf(client.accountId)).resolves.toEqual([
      'Tu plan está en pausa hasta el 30 sep.',
      'Tu plan está en pausa hasta el 5 oct.',
      'Tu pausa terminó: ya puedes reservar.',
    ]);
    await expect(
      world.prisma.healthPauseChange.findMany({
        where: { healthPauseId: id },
        orderBy: { changedAt: 'asc' },
        select: { kind: true },
      }),
    ).resolves.toEqual([
      { kind: 'granted' },
      { kind: 'changed' },
      { kind: 'ended' },
    ]);
  });

  it('counts a class again when the first day moves past it', async () => {
    const client = await world.newClient('Primer día');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.book(plan, '2026-09-11', { attendance: 'NO_SHOW' });
    const { id } = await world.grant(
      client.clientId,
      '2026-09-10',
      '2026-09-30',
    );

    await change(id, 1, '2026-09-15', '2026-09-30');
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-26, 5, ACTIVE',
    ]);
    // And comes back when it moves again before it.
    await change(id, 2, '2026-09-10', '2026-09-30');
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-31, 6, ACTIVE',
    ]);
    // She spends every one she has: there is none to count again.
    await world.prisma.subscription.update({
      where: { id: plan.id },
      data: { remainingClassAllowance: 0 },
    });
    await expect(
      pauseCodeOf(change(id, 3, '2026-09-15', '2026-09-30')),
    ).resolves.toBe('health_pause_class_already_used');
  });

  it('returns and counts again an extra class on its own row', async () => {
    const client = await world.newClient('Clase extra');
    const plan = await world.sell(
      client.clientId,
      '2026-09-01',
      '2026-10-10',
      0,
    );
    const booking = await world.book(plan, '2026-09-11');
    await world.prisma.allowanceAdjustment.createMany({
      data: [
        { classes: 1, reason: 'CAMPAIGN' as const, bookingId: null },
        { classes: -1, reason: 'CONSUMPTION' as const, bookingId: booking.id },
        { classes: 1, reason: 'CLASS_RETURN' as const, bookingId: null },
      ].map((row) => ({
        ...row,
        subscriptionId: plan.id,
        clientId: client.clientId,
        authorAccountId: world.administrator.accountId,
      })),
    });
    const net = async () =>
      (
        await world.prisma.allowanceAdjustment.aggregate({
          where: { subscriptionId: plan.id, deletedAt: null },
          _sum: { classes: true },
        })
      )._sum.classes;

    const { id } = await world.grant(
      client.clientId,
      '2026-09-10',
      '2026-09-30',
    );
    await expect(net()).resolves.toBe(2);
    await change(id, 1, '2026-09-15', '2026-09-30');
    await expect(net()).resolves.toBe(1);
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-26, 0, ACTIVE',
    ]);
  });

  it('shares a plan with another pause, but never a day', async () => {
    const client = await world.newClient('Dos pausas');
    await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    await world.grant(client.clientId, '2026-09-05', '2026-09-20');
    const second = await world.grant(
      client.clientId,
      '2026-10-01',
      '2026-10-10',
    );

    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-11-05, 5, ACTIVE',
    ]);
    await expect(
      pauseCodeOf(world.grant(client.clientId, '2026-09-25', '2026-10-01')),
    ).resolves.toBe('health_pause_overlaps');
    await change(second.id, 1, '2026-10-01', '2026-10-05');
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-10-31, 5, ACTIVE',
    ]);
  });

  it('puts everything back when it is removed before it starts', async () => {
    const client = await world.newClient('Quitada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const freeze = await world.freeze(
      plan,
      'APPROVED',
      '2026-10-05',
      '2026-10-11',
    );
    await world.sell(client.clientId, '2026-11-30', '2026-12-29');
    const before = await world.plansOf(client.clientId);
    const { id } = await world.grant(
      client.clientId,
      '2026-10-01',
      '2026-10-20',
    );
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-12-12, 5, ACTIVE',
      '2026-12-13 → 2027-01-11, 5, ACTIVE',
    ]);

    await end(id, 1);
    await end(id, 1);

    await expect(world.plansOf(client.clientId)).resolves.toEqual(before);
    await expect(
      world.prisma.freeze.findUniqueOrThrow({ where: { id: freeze.id } }),
    ).resolves.toMatchObject({
      state: 'APPROVED',
      endsOn: freeze.endsOn,
      decidedAt: freeze.decidedAt,
    });
    // Nothing is deleted: the row and its history stay.
    await expect(
      world.prisma.healthPause.findUniqueOrThrow({
        where: { id },
        select: { deletedAt: true, changes: { select: { kind: true } } },
      }),
    ).resolves.toEqual({
      deletedAt: today,
      changes: [{ kind: 'granted' }, { kind: 'removed' }],
    });
    await expect(world.noticesOf(client.accountId)).resolves.toEqual([
      'Tu plan estará en pausa del 1 oct al 20 oct.',
      // Audit finding 4-23: the one it had covered is hers again.
      'Vuelve tu pausa del 5 al 11 oct.',
    ]);
  });

  it('gives a shortened normal pause its days back when the first day moves', async () => {
    const client = await world.newClient('Normal acortada');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    const freeze = await world.freeze(
      plan,
      'APPROVED',
      '2026-09-10',
      '2026-09-24',
    );
    const { id } = await world.grant(
      client.clientId,
      '2026-09-16',
      '2026-09-30',
    );
    // Fifteen days, less the nine the normal one did not use.
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-12-05, 5, ACTIVE',
    ]);

    await change(id, 1, '2026-09-20', '2026-09-30');

    // Eleven days, less five.
    await expect(world.plansOf(client.clientId)).resolves.toEqual([
      '2026-09-01 → 2026-12-05, 5, ACTIVE',
    ]);
    await expect(
      world.prisma.freeze.findUniqueOrThrow({
        where: { id: freeze.id },
        select: { state: true, endsOn: true },
      }),
    ).resolves.toEqual({
      state: 'APPROVED',
      endsOn: new Date('2026-09-19T00:00:00.000Z'),
    });
  });

  it('keeps the Coordinator within sixty days, and off an older first day', async () => {
    const client = await world.newClient('Hace meses');
    await world.sell(client.clientId, '2026-07-01', '2026-10-10');
    const asCoordinator = (startsOn: string, endsOn: string) =>
      world.pauses().grant(
        {
          clientId: client.clientId,
          startsOn: day(startsOn),
          endsOn: day(endsOn),
          note: null,
          requestKey: randomUUID(),
        },
        world.coordinator,
      );
    await expect(
      pauseCodeOf(asCoordinator('2026-07-22', '2026-09-30')),
    ).resolves.toBe('health_pause_starts_too_early');
    const { id } = await world.grant(
      client.clientId,
      '2026-07-22',
      '2026-09-30',
    );
    const changeTo = (startsOn: string, endsOn: string, version: number) =>
      pauseCodeOf(
        world
          .pauses()
          .change(
            { id, startsOn: day(startsOn), endsOn: day(endsOn), version },
            world.coordinator,
          ),
      );
    await expect(changeTo('2026-08-01', '2026-09-30', 1)).resolves.toBe(
      'health_pause_starts_too_early',
    );
    await expect(changeTo('2026-07-22', '2026-10-05', 1)).resolves.toBe(
      'resolved',
    );
    const read = (principal: typeof world.coordinator) =>
      world.pauses().list({ clientId: client.clientId }, principal);
    await expect(read(world.coordinator)).resolves.toMatchObject({
      earliestStartsOn: day('2026-07-23'),
      pauses: [{ id, canChangeFirstDay: false }],
    });
    await expect(read(world.administrator)).resolves.toMatchObject({
      earliestStartsOn: null,
      pauses: [{ id, canChangeFirstDay: true }],
    });
    await expect(
      pauseCodeOf(world.pauses().end({ id, version: 2 }, world.coordinator)),
    ).resolves.toBe('resolved');
  });

  it('changes only the note without telling her', async () => {
    const client = await world.newClient('Nota');
    await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
      { note: 'Reposo' },
    );

    await change(id, 1, '2026-09-21', '2026-09-30', { note: null });

    await expect(
      world.prisma.healthPause.findUniqueOrThrow({
        where: { id },
        select: { note: true, version: true },
      }),
    ).resolves.toEqual({ note: null, version: 2 });
    await expect(world.noticesOf(client.accountId)).resolves.toHaveLength(1);
  });

  it('lets one through when two people change it at once', async () => {
    const client = await world.newClient('Cambio a la vez');
    await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-21',
      '2026-09-30',
    );

    const results = await Promise.all([
      pauseCodeOf(change(id, 1, '2026-09-21', '2026-10-05')),
      pauseCodeOf(change(id, 1, '2026-09-21', '2026-10-06')),
    ]);

    expect(results.sort()).toEqual(['health_pause_changed', 'resolved']);
    const [plan] = await world.plansOf(client.clientId);
    expect(['2026-10-25', '2026-10-26']).toContain(plan.slice(13, 23));
  });

  // Audit finding 4-23: a normal pause cut short gets its days back too.
  it('names the pause that is whole again when it is removed', async () => {
    const client = await world.newClient('Vuelve entera');
    const plan = await world.sell(client.clientId, '2026-09-01', '2026-11-29');
    await world.freeze(plan, 'APPROVED', '2026-09-18', '2026-10-02');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-25',
      '2026-10-05',
    );

    await end(id, 1);

    await expect(world.noticesOf(client.accountId)).resolves.toEqual([
      'Tu plan estará en pausa del 25 sep al 5 oct.',
      'Vuelve tu pausa del 18 sep al 2 oct.',
    ]);
  });

  it('says there is no pause left when none comes back', async () => {
    const client = await world.newClient('No vuelve ninguna');
    await world.sell(client.clientId, '2026-09-01', '2026-10-10');
    const { id } = await world.grant(
      client.clientId,
      '2026-09-25',
      '2026-10-05',
    );

    await end(id, 1);

    await expect(world.noticesOf(client.accountId)).resolves.toEqual([
      'Tu plan estará en pausa del 25 sep al 5 oct.',
      'Tu plan ya no tendrá pausa.',
    ]);
  });
});
