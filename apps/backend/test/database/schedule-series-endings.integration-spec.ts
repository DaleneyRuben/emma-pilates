import { PrismaBookingCommands } from '../../src/booking/commands/prisma-booking-commands';
import { createPrismaScheduleAdministration } from '../../src/booking/administration/prisma-schedule-administration';
import { createPrismaScheduleBatch } from '../../src/booking/administration/prisma-schedule-batch';
import { createPrismaSchedulePauses } from '../../src/booking/administration/prisma-schedule-pauses';
import { listSessionsAcrossBranches } from '../../src/booking/session-availability';
import { createPrismaSessionMaterializer } from '../../src/booking/sessions/prisma-session-materializer';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  closureNow,
  startClosureWorld,
  type ClosureWorld,
} from './account-closure-test-support';

const civil = (date: string) => new Date(`${date}T00:00:00.000Z`);
const bolivia = (date: string, time: string) =>
  new Date(`${date}T${time}:00.000-04:00`);
const now = closureNow;
const clock = { now: () => now };

describe('a series saved twice, or ended while paused', () => {
  let world: ClosureWorld;
  beforeAll(async () => {
    world = await startClosureWorld();
  });
  afterAll(async () => {
    await world?.stop();
  });
  const centro = deterministicId('branch:centro');
  const mat = deterministicId('class-type:mat');
  const daniela = deterministicId('staff-member:daniela');
  const schedules = () =>
    createPrismaScheduleAdministration(world.prisma, clock);
  const shownAt = async (startsAt: Date) =>
    (
      await listSessionsAcrossBranches(world.prisma)({
        branchId: centro,
        from: startsAt,
        until: new Date(startsAt.getTime() + 60_000),
        limit: 10,
        includeCancelled: true,
      })
    ).map((session) => session.cancellation?.cause ?? 'open');

  describe('saving a series twice', () => {
    const tuesday = {
      branchId: centro,
      classTypeId: mat,
      trainerStaffMemberId: daniela,
      capacity: 10,
      effectiveFrom: civil('2026-09-22'),
      rows: [{ weekday: 2, startsAtLocal: '06:00', durationMinutes: 50 }],
    };
    const slot = bolivia('2026-10-06', '06:00');
    let saves: number;

    beforeAll(async () => {
      const batch = createPrismaScheduleBatch(world.prisma, clock);
      // The first answer is lost, so the same form is saved again.
      await batch.createSchedules(tuesday, world.administrator);
      await batch.createSchedules(tuesday, world.administrator);
      saves = await world.prisma.sessionSchedule.count({
        where: {
          branchId: centro,
          classTypeId: mat,
          weekday: 2,
          startsAtLocal: new Date('1970-01-01T06:00:00.000Z'),
        },
      });
    });

    it('the slot has one open class after both saves', async () => {
      await expect(shownAt(slot)).resolves.toEqual(['open']);
    });

    it('saving the same series again leaves one series', () => {
      expect(saves).toBe(1);
    });

    it('a class cancelled on that series stays cancelled after the hourly job', async () => {
      const session = await world.prisma.session.findFirstOrThrow({
        where: { branchId: centro, startsAt: slot, state: 'SCHEDULED' },
      });
      await new PrismaBookingCommands(world.prisma, () => now).cancelSession(
        { sessionId: session.id },
        world.administrator,
      );
      expect(await shownAt(slot)).not.toContain('open');
      await createPrismaSessionMaterializer(
        world.prisma,
        clock,
      ).materializeSessions();
      expect(await shownAt(slot)).not.toContain('open');
    });
  });

  describe('ending a series', () => {
    const pausedSeries = async (startsAtLocal: string, pause: boolean) => {
      const { schedule } = await schedules().createSchedule(
        {
          branchId: centro,
          classTypeId: mat,
          trainerStaffMemberId: daniela,
          weekday: 4,
          startsAtLocal,
          durationMinutes: 50,
          capacity: 10,
          effectiveFrom: civil('2026-09-22'),
        },
        world.administrator,
      );
      if (pause) {
        await createPrismaSchedulePauses(world.prisma, clock).pauseSchedule(
          {
            sessionScheduleId: schedule.id,
            pausedFrom: civil('2026-10-01'),
            pausedUntil: null,
          },
          world.administrator,
        );
      }
      await schedules().endSchedule(
        { sessionScheduleId: schedule.id, effectiveFrom: civil('2026-09-25') },
        world.administrator,
      );
    };

    it('an ended series that was not paused leaves nothing', async () => {
      await pausedSeries('05:00', false);
      await expect(shownAt(bolivia('2026-10-08', '05:00'))).resolves.toEqual(
        [],
      );
    });

    it('an ended series that was paused leaves nothing', async () => {
      await pausedSeries('06:00', true);
      await expect(shownAt(bolivia('2026-10-08', '06:00'))).resolves.toEqual(
        [],
      );
    });
  });
});
