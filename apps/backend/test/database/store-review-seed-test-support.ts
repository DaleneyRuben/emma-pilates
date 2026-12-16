import type { PrismaClient } from '../../src/generated/prisma/client';
import { isBeyondBookingWindow } from '../../src/booking/studio-settings/studio-settings';

export type Logged = { event: string; fields: Record<string, unknown> };

export const reviewEmails = {
  client: 'revision-tiendas@emmapilatesstudio.com',
  trainer: 'revision-staff@emmapilatesstudio.com',
  nutritionist: 'revision-nutricion@emmapilatesstudio.com',
};

// The review Branch's scheduled classes from `from` for `days` days, with
// their live Bookings.
export const reviewSessionsAhead = async (
  prisma: PrismaClient,
  branchId: string,
  from: Date,
  days: number,
) => {
  const sessions = await prisma.session.findMany({
    where: {
      branchId,
      state: 'SCHEDULED',
      startsAt: {
        gt: from,
        lt: new Date(from.getTime() + days * 24 * 60 * 60 * 1_000),
      },
    },
    orderBy: { startsAt: 'asc' },
    select: {
      id: true,
      startsAt: true,
      capacity: true,
      _count: { select: { bookings: { where: { state: 'BOOKED' } } } },
    },
  });
  return sessions.map((session) => ({
    id: session.id,
    startsAt: session.startsAt,
    capacity: session.capacity,
    booked: session._count.bookings,
  }));
};

// The ones a Client can book now: the Booking Window counts civil days.
export const bookableReviewSessions = async (
  prisma: PrismaClient,
  branchId: string,
  from: Date,
  windowDays = 7,
) =>
  (await reviewSessionsAhead(prisma, branchId, from, windowDays)).filter(
    (session) => !isBeyondBookingWindow(session.startsAt, from, windowDays),
  );
