import { randomUUID } from 'node:crypto';
import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import {
  startCloseDaysWorld,
  type CloseDaysWorld,
} from './close-days-test-support';
import { day, pauseCodeOf } from './health-pause-test-support';
import { fixtures } from './payment-lifecycle-test-support';

const at = (date: string) => new Date(`${date}T14:00:00.000Z`);
const civil = (date: Date) => date.toISOString().slice(0, 10);
const monthly = fixtures.plans.find((p) => p.name === 'Paquete de 8 clases')!;
const quarterly = fixtures.plans.find((p) => p.durationDays === 90)!;
const opening = '2026-10-05';
const later = '2026-10-20';

// Booking ADR-0017 and ADR-0018: a Plan moved to a new Opening Date keeps the
// days she can book, plus the paused days that still fall inside it.
describe('moving the Opening Date with a pause already granted', () => {
  let world: CloseDaysWorld;

  beforeEach(async () => {
    world = await startCloseDaysWorld();
    await setOpening(opening, '2026-09-21');
  });
  afterEach(async () => {
    await world?.stop();
  });

  const settings = (date: string) =>
    createPrismaStudioSettings(world.prisma, { now: () => at(date) });
  const setOpening = async (openingDate: string, date: string) => {
    const current = await readCurrentStudioSettings(world.prisma);
    return settings(date).update(
      {
        expectedVersion: current.version,
        values: {
          minimumBookings: current.minimumBookings,
          taxRatePercent: current.taxRatePercent,
          renewalTargetMonths1To6Percent:
            current.renewalTargetMonths1To6Percent,
          renewalTargetMonths7To12Percent:
            current.renewalTargetMonths7To12Percent,
          renewalTargetFromMonth13Percent:
            current.renewalTargetFromMonth13Percent,
          openingDate,
        },
      },
      world.administrator,
    );
  };
  const sell = async (
    client: { clientId: string },
    plan: { id: string } = monthly,
    startsOn = opening,
  ) => {
    const { id } = await world.commands(at('2026-09-22')).recordCashPayment(
      {
        clientId: client.clientId,
        planId: plan.id,
        branchId: fixtures.branches[0].id,
        startsOn,
      },
      world.administrator,
      randomUUID(),
    );
    return world.prisma.subscription.findFirstOrThrow({
      where: { paymentId: id },
    });
  };
  const livePauses = async (clientId: string) =>
    (
      await world.prisma.healthPause.findMany({
        where: { clientId, deletedAt: null },
        orderBy: { startsOn: 'asc' },
      })
    ).map(({ startsOn, endsOn }) => `${civil(startsOn)} → ${civil(endsOn)}`);
  const versionOf = async (id: string) =>
    (await world.prisma.healthPause.findUniqueOrThrow({ where: { id } }))
      .version;

  it('keeps her days and only the paused ones left, and the pause can be ended', async () => {
    const andrea = await world.newClient('Andrea');
    await sell(andrea);
    const pause = await world.grant(andrea.clientId, opening, later, {
      now: at('2026-09-23'),
    });

    await expect(
      settings('2026-09-25').openingMoves(later, world.administrator),
    ).resolves.toEqual({ plans: 1 });
    await setOpening(later, '2026-09-25');

    // Thirty days to book, and the 20th still paused.
    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-19',
    ]);
    await expect(livePauses(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-10-20',
    ]);
    await expect(
      pauseCodeOf(
        world.grant(andrea.clientId, '2026-11-03', '2026-11-05', {
          now: at('2026-10-09'),
        }),
      ),
    ).resolves.toBe('resolved');
    await world
      .pauses(at('2026-10-10'))
      .end(
        { id: pause.id, version: await versionOf(pause.id) },
        world.administrator,
      );
    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-21',
    ]);
  });

  it('takes off, with its note, a pause that is over before the new opening', async () => {
    const andrea = await world.newClient('Andrea');
    await sell(andrea);
    const pause = await world.grant(andrea.clientId, opening, '2026-10-12', {
      now: at('2026-09-23'),
      note: 'Rodilla',
    });

    await setOpening(later, '2026-09-25');

    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-18',
    ]);
    await expect(
      world.prisma.healthPause.findUniqueOrThrow({
        where: { id: pause.id },
        select: { note: true, deletedAt: true },
      }),
    ).resolves.toEqual({ note: null, deletedAt: at('2026-09-25') });
  });

  it('moves a Plan whose pause lies further ahead with that pause whole', async () => {
    const andrea = await world.newClient('Andrea');
    await sell(andrea);
    await world.grant(andrea.clientId, '2026-10-26', '2026-10-30', {
      now: at('2026-09-23'),
    });

    await setOpening(later, '2026-09-25');

    await expect(livePauses(andrea.clientId)).resolves.toEqual([
      '2026-10-26 → 2026-10-30',
    ]);
    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-23',
    ]);
  });

  it('counts a day the studio closed inside the pause once', async () => {
    const andrea = await world.newClient('Andrea');
    await sell(andrea);
    await world.grant(andrea.clientId, opening, '2026-10-21', {
      now: at('2026-09-23'),
    });
    await world.close('2026-10-20', '2026-10-20');

    await setOpening(later, '2026-09-25');

    // Closed the 20th, paused the 21st, and thirty days from the 22nd.
    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-20',
    ]);
  });

  it('gives her pause to the first Plan when it now covers those days, and both keep theirs', async () => {
    const andrea = await world.newClient('Andrea');
    const first = await sell(andrea);
    await world.sell(andrea.clientId, '2026-11-04', '2026-12-03');
    const pause = await world.grant(
      andrea.clientId,
      '2026-11-10',
      '2026-11-12',
      { now: at('2026-09-23') },
    );

    await setOpening(later, '2026-09-25');

    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-21',
      '2026-11-22 → 2026-12-21',
    ]);
    await expect(
      world.prisma.healthPause.findUniqueOrThrow({
        where: { id: pause.id },
        select: { subscriptionId: true },
      }),
    ).resolves.toEqual({ subscriptionId: first.id });
    await expect(
      pauseCodeOf(
        world
          .pauses(at('2026-10-21'))
          .end(
            { id: pause.id, version: await versionOf(pause.id) },
            world.administrator,
          ),
      ),
    ).resolves.toBe('resolved');
    await expect(world.termsOf(andrea.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-18',
      '2026-11-19 → 2026-12-18',
    ]);
  });

  it.each([
    ['2026-10-16', '2026-10-22', '2027-01-20', 'APPROVED', later],
    ['2026-10-07', '2026-10-12', '2027-01-17', 'WITHDRAWN', '2026-10-07'],
  ])(
    'does the same with an approved Freeze from %s to %s',
    async (startsOn, endsOn, planEndsOn, state, freezeStartsOn) => {
      const valeria = await world.newClient('Valeria');
      const plan = await sell(valeria, quarterly);
      const { id } = await world
        .commands(at('2026-09-23'))
        .requestFreeze(
          { subscriptionId: plan.id, startsOn, endsOn, reason: 'Viaje' },
          valeria,
        );
      await world
        .commands(at('2026-09-23'))
        .decideFreeze(
          { freezeId: id, decision: 'approved' },
          world.administrator,
        );

      await setOpening(later, '2026-09-25');

      await expect(world.termsOf(valeria.clientId)).resolves.toEqual([
        `2026-10-20 → ${planEndsOn}`,
      ]);
      await expect(
        world.prisma.freeze.findUniqueOrThrow({
          where: { id },
          select: { state: true, startsOn: true, endsOn: true },
        }),
      ).resolves.toEqual({
        state,
        startsOn: day(freezeStartsOn),
        endsOn: day(endsOn),
      });
    },
  );

  it('leaves off a Freeze the health pause replaced when the Plan now starts after it', async () => {
    const valeria = await world.newClient('Valeria');
    const plan = await sell(valeria, quarterly);
    const member = world.commands(at('2026-09-23'));
    const { id } = await member.requestFreeze(
      {
        subscriptionId: plan.id,
        startsOn: '2026-10-07',
        endsOn: '2026-10-12',
        reason: 'Viaje',
      },
      valeria,
    );
    await member.decideFreeze(
      { freezeId: id, decision: 'approved' },
      world.administrator,
    );
    const pause = await world.grant(
      valeria.clientId,
      '2026-10-06',
      '2026-10-25',
      { now: at('2026-09-24') },
    );
    await setOpening(later, '2026-09-25');

    await world
      .pauses(at('2026-09-26'))
      .end(
        { id: pause.id, version: await versionOf(pause.id) },
        world.administrator,
      );

    await expect(world.termsOf(valeria.clientId)).resolves.toEqual([
      '2026-10-20 → 2027-01-17',
    ]);
    await expect(
      world.prisma.freeze.findUniqueOrThrow({
        where: { id },
        select: { state: true },
      }),
    ).resolves.toEqual({ state: 'WITHDRAWN' });
  });

  it('moves a Plan with no pause as before', async () => {
    const paused = await world.newClient('Andrea');
    await sell(paused);
    await world.grant(paused.clientId, opening, later, {
      now: at('2026-09-23'),
    });
    const plain = await world.newClient('Sin pausa');
    await sell(plain);

    await setOpening(later, '2026-09-25');

    await expect(world.termsOf(plain.clientId)).resolves.toEqual([
      '2026-10-20 → 2026-11-18',
    ]);
  });
});
