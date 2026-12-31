import { PrismaClient } from '../../src/generated/prisma/client';
import { createPrismaAdapter } from '../../src/database/prisma-adapter';
import {
  findTrainerPendingAttendance,
  findTrainerScheduleSessions,
} from '../../src/booking/trainer-schedule-sessions';
import {
  bookingClock as clock,
  createFixture,
} from './booking-command-test-support';
import {
  DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

const minute = 60 * 1_000;
// La Paz wall clock on a civil date, as an instant (UTC−4).
const local = (date: string, time: string) =>
  new Date(`${date}T${time}:00.000-04:00`);

// BG-4 (boards E-I01, I14, I14T): «Asistencia pendiente» on today's agenda
// and «Pendiente de ayer» for earlier days. The clock is 10:00 on Sep 15.
describe('The Trainer’s pending attendance', () => {
  let context: DatabaseTestContext;
  let prisma: PrismaClient;
  let fixture: Awaited<ReturnType<typeof createFixture>>;
  let classTypeId: string;

  const sessionAt = async (
    startsAt: Date,
    options: { booked?: boolean; attended?: boolean } = {},
  ) => {
    const session = await prisma.session.create({
      data: {
        branchId: fixture.branchId,
        classTypeId,
        trainerStaffMemberId: fixture.trainerId,
        startsAt,
        endsAt: new Date(startsAt.getTime() + 50 * minute),
        capacity: 8,
      },
    });
    if (options.booked ?? true) {
      const booking = await prisma.booking.create({
        data: {
          sessionId: session.id,
          clientId: fixture.clientId,
          subscriptionId: fixture.subscriptionId,
          createdByAccountId: fixture.accountId,
        },
      });
      if (options.attended === true) {
        await prisma.attendanceRecord.create({
          data: {
            bookingId: booking.id,
            outcome: 'ATTENDED',
            recordedByAccountId: fixture.accountId,
            recordedAt: session.endsAt,
          },
        });
      }
    }
    return session.id;
  };

  beforeAll(async () => {
    context = await startDatabaseTestContext();
    prisma = new PrismaClient({
      adapter: createPrismaAdapter(context.databaseUrl),
    });
    fixture = await createFixture(prisma, {
      now: clock,
      startsAt: local('2026-09-16', '19:00'),
    });
    classTypeId = (
      await prisma.session.findUniqueOrThrow({
        where: { id: fixture.sessionId },
      })
    ).classTypeId;
  });

  afterAll(async () => {
    await prisma?.$disconnect();
    await context?.stop();
  });

  it('flags today’s ended classes without attendance, and only those', async () => {
    const endedPending = await sessionAt(local('2026-09-15', '07:00'));
    const endedTaken = await sessionAt(local('2026-09-15', '08:00'), {
      attended: true,
    });
    const endedEmpty = await sessionAt(local('2026-09-15', '06:00'), {
      booked: false,
    });
    const later = await sessionAt(local('2026-09-15', '18:00'));

    const today = await findTrainerScheduleSessions(
      prisma,
      () => clock,
    )({
      trainerStaffMemberId: fixture.trainerId,
      on: new Date('2026-09-15T00:00:00.000Z'),
      includeCancelled: false,
    });
    const pendingOf = new Map(
      today.map((session) => [session.sessionId, session.attendancePending]),
    );
    expect(pendingOf).toEqual(
      new Map([
        [endedEmpty, false],
        [endedPending, true],
        [endedTaken, false],
        [later, false],
      ]),
    );
  });

  it('lists every earlier class still to save, however old, oldest first', async () => {
    const yesterday = await sessionAt(local('2026-09-14', '09:00'));
    const lastMonth = await sessionAt(local('2026-08-03', '09:00'));
    const beforeThat = await sessionAt(local('2026-07-30', '09:00'));
    await sessionAt(local('2026-09-13', '09:00'), { attended: true });
    const cancelled = await sessionAt(local('2026-09-12', '09:00'));
    await prisma.session.update({
      where: { id: cancelled },
      data: {
        state: 'CANCELLED',
        cancellationCause: 'MINIMUM_NOT_MET',
        cancelledAt: local('2026-09-12', '06:00'),
      },
    });

    const pending = await findTrainerPendingAttendance(
      prisma,
      () => clock,
    )({
      trainerStaffMemberId: fixture.trainerId,
    });

    expect(pending.map((session) => session.sessionId)).toEqual([
      beforeThat,
      lastMonth,
      yesterday,
    ]);
    expect(pending[2]).toMatchObject({
      attendancePending: true,
      bookedCount: 1,
      cancellation: null,
    });
  });
});
