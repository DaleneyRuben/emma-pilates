import type { Prisma, PrismaClient } from '../generated/prisma/client';
import {
  boliviaDate,
  boliviaInstant,
  boliviaMonth,
} from '../time/bolivia-time';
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

// BG-4: the attendance-reminder sweep's «still due» rule without its sent
// column: a held class that ended, someone booked, and no Attendance saved.
const pendingAttendance = (now: Date): Prisma.SessionWhereInput => ({
  state: 'SCHEDULED',
  endsAt: { lte: now },
  bookings: { some: { state: 'BOOKED' } },
  NOT: {
    bookings: { some: { state: 'BOOKED', attendanceRecord: { isNot: null } } },
  },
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
// oldest first, back to the first day of the previous month (the pay
// statement that a late Attendance can still change).
export const findTrainerPendingAttendance =
  (prisma: PrismaClient, now: () => Date = () => new Date()) =>
  async (input: {
    trainerStaffMemberId: string;
  }): Promise<TrainerScheduleSession[]> => {
    const instant = now();
    const today = boliviaDate(instant);
    const thisMonth = boliviaMonth(instant);
    const previousMonth = new Date(
      Date.UTC(thisMonth.getUTCFullYear(), thisMonth.getUTCMonth() - 1, 1),
    );
    return readSessions(
      prisma,
      {
        trainerStaffMemberId: input.trainerStaffMemberId,
        ...pendingAttendance(instant),
        startsAt: {
          gte: boliviaInstant(previousMonth, 0),
          lt: boliviaInstant(today, 0),
        },
      },
      instant,
    );
  };
