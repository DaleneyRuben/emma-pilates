import type { Prisma } from '../../generated/prisma/client';
import {
  BookingCancellationCause,
  BookingState,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { restoreBookedClass } from '../commands/restore-class';

type Transaction = Prisma.TransactionClient;

export type FreezeCancellation = { bookingId: string; subscriptionId: string };

const day = 24 * 60 * 60 * 1_000;

// A Session occupies the Bolivia civil date of its start. Comparing against
// UTC midnight would cancel the previous evening's class in La Paz.
export const sessionInside = (startsOn: Date, endsOn: Date) => ({
  startsAt: {
    gte: new Date(boliviaDate(startsOn).getTime() - day),
    lt: new Date(endsOn.getTime() + 2 * day),
  },
});

export const onFreezeDate = (
  startsAt: Date,
  startsOn: Date,
  endsOn: Date,
): boolean => {
  const civil = boliviaDate(startsAt).getTime();
  return civil >= startsOn.getTime() && civil <= endsOn.getTime();
};

/** The Bookings of the frozen plan on the frozen days, still ahead. */
export const bookingsInsideFreeze = async (
  transaction: Transaction,
  input: {
    subscriptionId: string;
    clientId: string;
    startsOn: Date;
    endsOn: Date;
    now: Date;
  },
): Promise<FreezeCancellation[]> => {
  const bookings = await transaction.booking.findMany({
    where: {
      subscriptionId: input.subscriptionId,
      clientId: input.clientId,
      state: BookingState.BOOKED,
      session: sessionInside(input.startsOn, input.endsOn),
    },
    select: { id: true, session: { select: { startsAt: true } } },
  });
  return bookings
    .filter(
      ({ session }) =>
        onFreezeDate(session.startsAt, input.startsOn, input.endsOn) &&
        session.startsAt.getTime() > input.now.getTime(),
    )
    .map(({ id }) => ({
      bookingId: id,
      subscriptionId: input.subscriptionId,
    }));
};

/** Cancels each one and gives its class back; answers how many. */
export const cancelForFreeze = async (
  transaction: Transaction,
  input: {
    clientId: string;
    bookings: readonly FreezeCancellation[];
    decidedAt: Date;
    decidedByAccountId: string;
  },
): Promise<number> => {
  const ids = input.bookings.map((booking) => booking.bookingId);
  if (ids.length === 0) return 0;
  // The state check requires cancelled_at >= created_at. The clock that
  // booked the class can sit after the clock that approves the Freeze.
  const latest = await transaction.booking.aggregate({
    where: { id: { in: ids } },
    _max: { createdAt: true },
  });
  const booked = latest._max.createdAt;
  const cancelled = await transaction.booking.updateMany({
    where: { id: { in: ids }, state: BookingState.BOOKED },
    data: {
      state: BookingState.CANCELLED,
      cancelledAt:
        booked !== null && booked > input.decidedAt ? booked : input.decidedAt,
      cancelledByAccountId: input.decidedByAccountId,
      cancellationCause: BookingCancellationCause.CLIENT_REQUEST,
    },
  });
  for (const booking of input.bookings) {
    await restoreBookedClass(transaction, {
      ...booking,
      clientId: input.clientId,
      now: input.decidedAt,
    });
  }
  return cancelled.count;
};

export type FreezeCancelledBooking = {
  bookingId: string;
  startsAt: string;
  classTypeName: string;
  branchName: string;
};

/** The same Bookings as the review lists them, soonest first. */
export const describeCancellations = async (
  transaction: Transaction,
  bookings: readonly FreezeCancellation[],
): Promise<FreezeCancelledBooking[]> => {
  if (bookings.length === 0) return [];
  const rows = await transaction.booking.findMany({
    where: { id: { in: bookings.map((booking) => booking.bookingId) } },
    orderBy: { session: { startsAt: 'asc' } },
    select: {
      id: true,
      session: {
        select: {
          startsAt: true,
          classType: { select: { name: true } },
          branch: { select: { name: true } },
        },
      },
    },
  });
  return rows.map(({ id, session }) => ({
    bookingId: id,
    startsAt: session.startsAt.toISOString(),
    classTypeName: session.classType.name,
    branchName: session.branch.name,
  }));
};
