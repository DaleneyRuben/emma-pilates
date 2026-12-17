import {
  AttendanceOutcome,
  BookingState,
  type Prisma,
} from '../../../generated/prisma/client';
import { addCivilDays, boliviaInstant } from '../../../time/bolivia-time';
import { boliviaWeek } from '../../commands/bolivia-week';

export type ClientHome = {
  welcomeSeen: boolean;
  attendedThisWeek: number;
  hasBooked: boolean;
  firstClass: { bookingId: string; startsAt: Date } | null;
};

// Follow-up 332: what Inicio's plan card and the one-time welcome need. Only
// attended classes count toward the week, Monday to Sunday in Bolivia; the
// first class is the next one of a client who has never had a class start.
// AFT-017c (owner, 2026-12-16): any Booking she ever made, a cancelled one
// too, ends the welcome.
export const readClientHome = async (
  prisma: Prisma.TransactionClient,
  clientId: string,
  now: Date,
): Promise<ClientHome> => {
  const week = boliviaWeek(now);
  const [client, attendedThisWeek, started, next, booked] = await Promise.all([
    prisma.client.findUniqueOrThrow({
      where: { id: clientId },
      select: { welcomeSeenAt: true },
    }),
    prisma.attendanceRecord.count({
      where: {
        outcome: AttendanceOutcome.ATTENDED,
        booking: {
          clientId,
          session: {
            startsAt: {
              gte: boliviaInstant(week.startsOn, 0),
              lt: boliviaInstant(addCivilDays(week.endsOn, 1), 0),
            },
          },
        },
      },
    }),
    prisma.booking.count({
      where: {
        clientId,
        state: BookingState.BOOKED,
        session: { startsAt: { lte: now } },
      },
    }),
    prisma.booking.findFirst({
      where: {
        clientId,
        state: BookingState.BOOKED,
        session: { startsAt: { gt: now } },
      },
      orderBy: [{ session: { startsAt: 'asc' } }, { id: 'asc' }],
      select: { id: true, session: { select: { startsAt: true } } },
    }),
    prisma.booking.findFirst({ where: { clientId }, select: { id: true } }),
  ]);

  return {
    welcomeSeen: client.welcomeSeenAt !== null,
    attendedThisWeek,
    hasBooked: booked !== null,
    firstClass:
      started === 0 && next !== null
        ? { bookingId: next.id, startsAt: next.session.startsAt }
        : null,
  };
};

// Records the first time only, so a second device does not move the date.
export const markWelcomeSeen = async (
  prisma: Prisma.TransactionClient,
  clientId: string,
  now: Date,
): Promise<void> => {
  await prisma.client.updateMany({
    where: { id: clientId, welcomeSeenAt: null },
    data: { welcomeSeenAt: now },
  });
};
