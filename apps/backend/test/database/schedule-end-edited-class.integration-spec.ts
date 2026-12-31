import { createPrismaScheduleAdministration } from '../../src/booking/administration/prisma-schedule-administration';
import { createPrismaSessionExceptions } from '../../src/booking/administration/prisma-session-exceptions';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  fixtureNow,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const civil = (date: string) => new Date(`${date}T00:00:00.000Z`);
const staff = (key: string) => deterministicId(`staff-member:${key}`);
const centro = deterministicId('branch:centro');

describe('ending a series with an edited class', () => {
  let world: EvaluationTestWorld;
  const admin = () => world.principalOf('paola.mendoza@example.com');
  const now = { now: () => fixtureNow };
  const schedules = () => createPrismaScheduleAdministration(world.prisma, now);
  const series = async (startsAtLocal: string, effectiveUntil?: Date) =>
    schedules().createSchedule(
      {
        branchId: centro,
        classTypeId: deterministicId('class-type:mat'),
        trainerStaffMemberId: staff('daniela'),
        weekday: 4,
        startsAtLocal,
        durationMinutes: 50,
        capacity: 10,
        effectiveFrom: civil('2026-09-22'),
        ...(effectiveUntil === undefined ? {} : { effectiveUntil }),
      },
      await admin(),
    );

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('ending an untouched series cancels every class and keeps none', async () => {
    const { schedule } = await series('12:00');
    const ended = await schedules().endSchedule(
      { sessionScheduleId: schedule.id, effectiveFrom: civil('2026-09-22') },
      await admin(),
    );
    expect(ended.keptSessions).toBe(0);
    expect(ended.cancelledSessions).toBeGreaterThan(1);
  });

  it('an edited class without bookings is not counted among those kept for their bookings', async () => {
    const { schedule } = await series('14:00');
    const [first] = await world.prisma.session.findMany({
      where: { sessionScheduleId: schedule.id },
      orderBy: { startsAt: 'asc' },
    });
    await createPrismaSessionExceptions(world.prisma, now).updateSession(
      { sessionId: first.id, capacity: 8 },
      await admin(),
    );
    const ended = await schedules().endSchedule(
      { sessionScheduleId: schedule.id, effectiveFrom: civil('2026-09-22') },
      await admin(),
    );
    const after = await world.prisma.session.findUniqueOrThrow({
      where: { id: first.id },
      select: { state: true, _count: { select: { bookings: true } } },
    });
    // The web reads keptSessions as «N con reservas se mantiene».
    expect({ kept: ended.keptSessions, ...after }).toEqual({
      kept: 0,
      state: 'CANCELLED',
      _count: { bookings: 0 },
    });
  });

  it('an edited class follows the date of the series it stands for', async () => {
    const { schedule } = await series('16:00');
    const [first, second] = await world.prisma.session.findMany({
      where: { sessionScheduleId: schedule.id },
      orderBy: { startsAt: 'asc' },
    });
    const days = (count: number) => count * 24 * 60 * 60 * 1_000;
    const move = (id: string, startsAt: Date) =>
      world.prisma.session.update({
        where: { id },
        data: {
          isException: true,
          startsAt,
          endsAt: new Date(startsAt.getTime() + 50 * 60_000),
        },
      });
    // The first goes to after the end, and the second to before it.
    await move(first.id, new Date(first.startsAt.getTime() + days(5)));
    await move(second.id, new Date(first.startsAt.getTime() + days(1)));
    await schedules().endSchedule(
      {
        sessionScheduleId: schedule.id,
        effectiveFrom: civil(
          new Date(first.startsAt.getTime() + days(3))
            .toISOString()
            .slice(0, 10),
        ),
      },
      await admin(),
    );
    const stateOf = async (id: string) =>
      (await world.prisma.session.findUniqueOrThrow({ where: { id } })).state;
    await expect(stateOf(first.id)).resolves.toBe('SCHEDULED');
    await expect(stateOf(second.id)).resolves.toBe('CANCELLED');
  });
});
