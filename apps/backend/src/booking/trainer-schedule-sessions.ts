import type { Prisma, PrismaClient } from '../generated/prisma/client';
import { boliviaDate, boliviaInstant } from '../time/bolivia-time';
import {
  cancellationFields,
  countBookingsAtCancellation,
  shownSessionStates,
  toSessionCancellation,
} from './sessions/session-cancellation';
import { nameInitials } from './client/name-initials';
import type { TrainerScheduleSession } from './trainer-schedule';

const hour = 60 * 60 * 1_000;

const sessionSelect = {
  id: true,
  ...cancellationFields,
  startsAt: true,
  endsAt: true,
  capacity: true,
  classType: { select: { name: true } },
  branch: { select: { name: true } },
  bookings: {
    where: { state: 'BOOKED' },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      client: { select: { name: true } },
      attendanceRecord: { select: { bookingId: true } },
    },
  },
} as const satisfies Prisma.SessionSelect;

/** A held class with someone booked and no Attendance saved. */
export const attendanceMissing = {
  state: 'SCHEDULED',
  bookings: { some: { state: 'BOOKED' } },
  NOT: {
    bookings: { some: { state: 'BOOKED', attendanceRecord: { isNot: null } } },
  },
} satisfies Prisma.SessionWhereInput;

// BG-4: the attendance-reminder sweep's «still due» rule without its sent
// column: one that ended.
const pendingAttendance = (now: Date): Prisma.SessionWhereInput => ({
  ...attendanceMissing,
  endsAt: { lte: now },
});

const readSessions = async (
  prisma: PrismaClient,
  where: Prisma.SessionWhereInput,
  now: Date,
): Promise<TrainerScheduleSession[]> => {
  const sessions = await prisma.session.findMany({
    where,
    select: sessionSelect,
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });
  const bookedAtCancellation = await countBookingsAtCancellation(
    prisma,
    sessions,
  );
  return sessions.map((session) => ({
    sessionId: session.id,
    classTypeName: session.classType.name,
    branchName: session.branch.name,
    startsAt: session.startsAt,
    endsAt: session.endsAt,
    capacity: session.capacity,
    bookedCount: session.bookings.length,
    attendeeInitials: session.bookings.map((booking) =>
      nameInitials(booking.client.name),
    ),
    cancellation: toSessionCancellation(session, bookedAtCancellation),
    attendancePending:
      session.state === 'SCHEDULED' &&
      session.endsAt <= now &&
      session.bookings.length > 0 &&
      session.bookings.every((booking) => booking.attendanceRecord === null),
  }));
};

// The Trainer's Sessions on one Bolivian civil day (UTC−4, no DST); FIX-042
// adds the day's cancelled ones, with their cause, when the agenda asks; E1 B
// adds who is coming, by initials only, for the agenda's hero.
export const findTrainerScheduleSessions =
  (prisma: PrismaClient, now: () => Date = () => new Date()) =>
  async (input: {
    trainerStaffMemberId: string;
    on: Date;
    includeCancelled: boolean;
  }): Promise<TrainerScheduleSession[]> => {
    const start = new Date(input.on.getTime() + 4 * hour);
    const end = new Date(start.getTime() + 24 * hour);
    return readSessions(
      prisma,
      {
        trainerStaffMemberId: input.trainerStaffMemberId,
        ...shownSessionStates(input.includeCancelled),
        startsAt: { gte: start, lt: end },
      },
      now(),
    );
  };

// BG-4 «Pendiente de ayer»: earlier days' classes still without Attendance,
// oldest first. Attendance never closes and an unsaved class pays Bs 0 until
// it is saved, so one stays however old it is.
export const findTrainerPendingAttendance =
  (prisma: PrismaClient, now: () => Date = () => new Date()) =>
  async (input: {
    trainerStaffMemberId: string;
  }): Promise<TrainerScheduleSession[]> => {
    const instant = now();
    return readSessions(
      prisma,
      {
        trainerStaffMemberId: input.trainerStaffMemberId,
        ...pendingAttendance(instant),
        startsAt: { lt: boliviaInstant(boliviaDate(instant), 0) },
      },
      instant,
    );
  };
