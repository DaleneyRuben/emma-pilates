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
});
