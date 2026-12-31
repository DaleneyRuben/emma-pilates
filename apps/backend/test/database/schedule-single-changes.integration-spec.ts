import { randomUUID } from 'node:crypto';
import { createPrismaScheduleAdministration } from '../../src/booking/administration/prisma-schedule-administration';
import { createPrismaCatalogAdministration } from '../../src/booking/administration/prisma-catalog-administration';
import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaSessionMaterializer } from '../../src/booking/sessions/prisma-session-materializer';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const civil = (date: string) => new Date(`${date}T00:00:00.000Z`);
const bolivia = (date: string, time: string) =>
  new Date(`${date}T${time}:00.000-04:00`);
const mat = deterministicId('class-type:mat');

// ADR-0059: one class cancelled or changed alone stays so, whatever happens to
// its weekly series afterwards. Mondays 09:00: 28 Sep, 5, 12 and 19 Oct.
describe('Classes changed alone and their weekly series', () => {
  let world: EvaluationTestWorld;
  let branchId: string;
  let trainerId: string;
  let substituteId: string;
  let seriesId: string;
  const schedules = () =>
    createPrismaScheduleAdministration(world.prisma, { now: () => fixtureNow });
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const hourlyJob = () =>
    createPrismaSessionMaterializer(world.prisma, {
      now: () => fixtureNow,
    }).materializeSessions();

  const trainer = async (name: string) =>
    (
      await world.prisma.staffMember.create({
        data: {
          name,
          role: 'TRAINER',
          branchAssignments: { create: { branchId } },
        },
      })
    ).id;
  const weekly = (more: object = {}) => ({
    branchId,
    classTypeId: mat,
    trainerStaffMemberId: trainerId,
    weekday: 1,
    startsAtLocal: '09:00',
    durationMinutes: 50,
    capacity: 8,
    ...more,
  });
  const on = (date: string) => ({
    branchId,
    startsAt: { gte: bolivia(date, '00:00'), lte: bolivia(date, '23:59') },
  });
  const scheduledOn = async (date: string) =>
    (
      await world.prisma.session.findMany({
        where: { ...on(date), state: 'SCHEDULED' },
        orderBy: { startsAt: 'asc' },
        select: { startsAt: true },
      })
    ).map(({ startsAt }) => startsAt);
  const classOn = (date: string) =>
    world.prisma.session.findFirstOrThrow({
      where: { ...on(date), state: 'SCHEDULED' },
    });
  const cancelAlone = async (date: string) =>
    new PrismaBookingCommands(world.prisma, () => fixtureNow).cancelSession(
      { sessionId: (await classOn(date)).id },
      await administrator(),
    );
  const replace = async (from: string, more: object = {}) => {
    const result = await schedules().replaceSchedule(
      {
        sessionScheduleId: seriesId,
        ...weekly({ trainerStaffMemberId: substituteId, ...more }),
        effectiveFrom: civil(from),
      },
      await administrator(),
    );
    await hourlyJob();
    return result;
  };

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  beforeEach(async () => {
    const branch = await world.prisma.branch.create({
      data: { name: `Sede ${randomUUID().slice(0, 6)}`, address: 'Calle 1' },
    });
    branchId = branch.id;
    trainerId = await trainer('Daniela');
    substituteId = await trainer('Emma');
    const { schedule } = await schedules().createSchedule(
      { ...weekly(), effectiveFrom: civil('2026-09-22') },
      await administrator(),
    );
    seriesId = schedule.id;
  });

  afterAll(async () => {
    await world?.stop();
  });

  it.each(['2026-10-19', '2026-10-05'])(
    'keeps a cancelled class cancelled when its series changes from %s',
    async (from) => {
      await cancelAlone('2026-10-12');

      const result = await replace(from);

      expect(await scheduledOn('2026-10-12')).toEqual([]);
      expect(await scheduledOn('2026-10-19')).toHaveLength(1);
      // «se cruzaban con otras clases» would not be true of it.
      expect(result.skipped).toBe(0);
    },
  );

  it.each(['2026-10-19', '2026-10-05'])(
    'keeps a moved class only at its new time when its series changes from %s',
    async (from) => {
      await schedules().updateSession(
        {
          sessionId: (await classOn('2026-10-12')).id,
          startsAt: bolivia('2026-10-12', '11:00'),
        },
        await administrator(),
      );

      await replace(from);

      expect(await scheduledOn('2026-10-12')).toEqual([
        bolivia('2026-10-12', '11:00'),
      ]);
    },
  );

  it('keeps the day of a class changed alone when the series takes another time, and through a second change', async () => {
    await cancelAlone('2026-10-12');

    const first = await replace('2026-10-05', { startsAtLocal: '10:00' });
    expect(await scheduledOn('2026-10-12')).toEqual([]);

    seriesId = first.replacement.id;
    await replace('2026-10-12', { startsAtLocal: '18:00' });
    expect(await scheduledOn('2026-10-12')).toEqual([]);
    expect(await scheduledOn('2026-10-19')).toEqual([
      bolivia('2026-10-19', '18:00'),
    ]);
  });

  it('gives the series its new weekday in full: a class cancelled on a Monday says nothing of Tuesdays', async () => {
    await cancelAlone('2026-10-12');

    await replace('2026-10-05', { weekday: 2 });

    expect(await scheduledOn('2026-10-12')).toEqual([]);
    expect(await scheduledOn('2026-10-13')).toHaveLength(1);
  });

  const book = async (date: string) => {
    const ana = await world.prisma.client.findUniqueOrThrow({
      where: { id: deterministicId('test-client:ana') },
      select: {
        id: true,
        subscriptions: { select: { id: true } },
        account: { select: { id: true } },
      },
    });
    await world.prisma.subscription.update({
      where: { id: ana.subscriptions[0].id },
      data: { remainingClassAllowance: { decrement: 1 } },
    });
    await world.prisma.booking.create({
      data: {
        sessionId: (await classOn(date)).id,
        clientId: ana.id,
        subscriptionId: ana.subscriptions[0].id,
        createdByAccountId: ana.account!.id,
        createdAt: fixtureNow,
      },
    });
  };

  it('does not bring back a booked class the change kept, once it is cancelled alone', async () => {
    await book('2026-10-12');
    await replace('2026-10-05');
    expect(await scheduledOn('2026-10-12')).toHaveLength(1);

    await cancelAlone('2026-10-12');
    await hourlyJob();

    expect(await scheduledOn('2026-10-12')).toEqual([]);
  });

  it('still adds the new time beside a booked class that does not cross it', async () => {
    await book('2026-10-12');

    await replace('2026-10-05', { startsAtLocal: '18:00' });

    expect(await scheduledOn('2026-10-12')).toEqual([
      bolivia('2026-10-12', '09:00'),
      bolivia('2026-10-12', '18:00'),
    ]);
  });

  // V06-11: the wrong trainer from the very first class.
  it('changes a series from its first class and leaves the old one no day', async () => {
    const first = '2026-09-28';
    const { schedule } = await schedules().createSchedule(
      {
        ...weekly({ startsAtLocal: '11:00' }),
        effectiveFrom: civil(first),
      },
      await administrator(),
    );
    seriesId = schedule.id;

    const { ended, replacement } = await replace(first, {
      startsAtLocal: '11:00',
    });

    expect(ended.effectiveUntil).toEqual(civil(first));
    const atEleven = await world.prisma.session.findMany({
      where: {
        ...on(first),
        state: 'SCHEDULED',
        startsAt: bolivia(first, '11:00'),
      },
      select: { trainerStaffMemberId: true, sessionScheduleId: true },
    });
    expect(atEleven).toEqual([
      { trainerStaffMemberId: substituteId, sessionScheduleId: replacement.id },
    ]);
    // It is on no list, and holds nobody: neither its trainer nor its type.
    const listed = await schedules().listSchedules(
      { branchId },
      await administrator(),
    );
    expect(listed.map(({ id }) => id)).not.toContain(schedule.id);
  });

  it('ends a series from its first class and then lets its branch close', async () => {
    const administration = createPrismaCatalogAdministration(world.prisma, {
      now: () => fixtureNow,
    });
    const first = civil('2026-09-28');
    await schedules().endSchedule(
      { sessionScheduleId: seriesId, effectiveFrom: civil('2026-09-22') },
      await administrator(),
    );
    const { schedule } = await schedules().createSchedule(
      { ...weekly(), effectiveFrom: first },
      await administrator(),
    );

    await schedules().endSchedule(
      { sessionScheduleId: schedule.id, effectiveFrom: first },
      await administrator(),
    );

    await expect(scheduledOn('2026-09-28')).resolves.toEqual([]);
    await expect(
      administration.archiveBranch({ branchId }, await administrator()),
    ).resolves.toMatchObject({ id: branchId });
  });

  it('refuses a change before the first class', async () => {
    const { schedule } = await schedules().createSchedule(
      {
        ...weekly({ startsAtLocal: '13:00' }),
        effectiveFrom: civil('2026-10-05'),
      },
      await administrator(),
    );

    await expect(
      schedules().endSchedule(
        { sessionScheduleId: schedule.id, effectiveFrom: civil('2026-10-04') },
        await administrator(),
      ),
    ).rejects.toMatchObject({ code: 'effective_date_invalid' });
  });
});
