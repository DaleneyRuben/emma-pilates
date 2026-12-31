import { findHeldSubscription } from './held-subscription';
import type { Prisma } from '../../generated/prisma/client';
import {
  BookingState,
  WaitlistClosureReason,
} from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { readCancellationWindowMinutes } from '../studio-settings/prisma-studio-settings';
import { findApprovedFreeze } from './eligible-subscription';
import { readOpenBookingWindowDays } from './open-booking-window';
import { refuseGuestPassLastPlace } from './guest-pass-reschedule';
import { rescheduleBooking } from './reschedule-booking';
import { moveConsumptionToBooking } from './restore-class';
import {
  loadSession,
  promoteWaitlistInTransaction,
  type WaitlistPromotionDependencies,
} from './waitlist-promotion';
import { overlappingBookingWhere } from './overlapping-booking';

// A move promotes the Waitlists of both Sessions, the target's first. Two
// Clients swapping Sessions would take them in opposite orders and deadlock,
// so every move first locks its two Sessions in one order. NO KEY UPDATE lets
// new Bookings still reference them.
export const lockSessionsOfMove = async (
  transaction: Prisma.TransactionClient,
  command: { bookingId: string; targetSessionId: string },
): Promise<void> => {
  await transaction.$queryRaw`
    SELECT id FROM booking.sessions
    WHERE id = ${command.targetSessionId}::uuid
       OR id = (SELECT session_id FROM booking.bookings
                WHERE id = ${command.bookingId}::uuid)
    ORDER BY id
    FOR NO KEY UPDATE`;
};

export function executeReschedule(
  transaction: Prisma.TransactionClient,
  command: { bookingId: string; targetSessionId: string },
  principal: AuthenticatedPrincipal,
  dependencies: WaitlistPromotionDependencies,
): Promise<{ id: string }> {
  const { now } = dependencies;
  return rescheduleBooking(command, {
    principal,
    loadBooking: async (bookingId) => {
      const booking = await transaction.booking.findUnique({
        where: { id: bookingId },
        select: {
          id: true,
          clientId: true,
          subscriptionId: true,
          state: true,
          rescheduledTo: {
            select: { id: true, sessionId: true, state: true },
          },
          session: {
            select: {
              id: true,
              branchId: true,
              startsAt: true,
              state: true,
            },
          },
        },
      });

      return booking === null
        ? null
        : {
            ...booking,
            state: booking.state.toLowerCase() as
              'booked' | 'cancelled' | 'rescheduled',
            movedTo:
              booking.rescheduledTo?.state === BookingState.BOOKED
                ? booking.rescheduledTo
                : null,
            session: {
              ...booking.session,
              state: booking.session.state.toLowerCase() as
                'scheduled' | 'cancelled',
            },
          };
    },
    loadSession: (sessionId) => loadSession(transaction, sessionId),
    countLiveBookings: (sessionId) =>
      transaction.booking.count({
        where: { sessionId, state: BookingState.BOOKED },
      }),
    findApprovedFreeze: ({ clientId, onDate }) =>
      findApprovedFreeze(transaction, { clientId, onDate }),
    findHeldSubscription: ({ clientId, onDate }) =>
      findHeldSubscription(transaction, { clientId, onDate }),
    findNotYetStartedSubscription: ({ subscriptionId, onDate }) =>
      transaction.subscription.findFirst({
        where: { id: subscriptionId, startsOn: { gt: boliviaDate(onDate) } },
        select: { startsOn: true },
      }),
    isPlanOver: async ({ subscriptionId, onDate }) =>
      (await transaction.subscription.count({
        where: { id: subscriptionId, endsOn: { lt: boliviaDate(onDate) } },
      })) > 0,
    hasOverlappingBooking: (window) =>
      transaction.booking
        .findFirst({
          where: overlappingBookingWhere(window),
          select: { id: true },
        })
        .then((booking) => booking !== null),
    reschedule: async (input) => {
      await refuseGuestPassLastPlace(transaction, input);
      const replacement = await transaction.booking.create({
        data: {
          sessionId: input.targetSessionId,
          clientId: input.clientId,
          subscriptionId: input.subscriptionId,
          createdByAccountId: input.rescheduledByAccountId,
        },
        select: { id: true },
      });

      const updated = await transaction.booking.updateMany({
        where: { id: input.bookingId, state: BookingState.BOOKED },
        data: {
          state: BookingState.RESCHEDULED,
          rescheduledAt: new Date(),
          rescheduledByAccountId: input.rescheduledByAccountId,
          rescheduledToBookingId: replacement.id,
        },
      });

      if (updated.count !== 1) {
        throw new Error('Booking is not reschedulable');
      }

      await moveConsumptionToBooking(transaction, {
        fromBookingId: input.bookingId,
        toBookingId: replacement.id,
      });

      // Booking ADR-0016: the place she leaves goes to that Waitlist, as a
      // cancellation's does.
      const left = await transaction.booking.findUniqueOrThrow({
        where: { id: input.bookingId },
        select: { sessionId: true },
      });
      // An entry of hers in either Session would book her again: in the one
      // she leaves now, in the one she enters when she cancels it (V02-03).
      await transaction.waitlistEntry.updateMany({
        where: {
          sessionId: { in: [left.sessionId, input.targetSessionId] },
          clientId: input.clientId,
          closedAt: null,
        },
        data: {
          closedAt: new Date(),
          closedByAccountId: input.rescheduledByAccountId,
          closureReason: WaitlistClosureReason.LEFT,
        },
      });
      await promoteWaitlistInTransaction(
        transaction,
        left.sessionId,
        dependencies,
      );

      return replacement;
    },
    now,
    cancellationWindowMinutes: () => readCancellationWindowMinutes(transaction),
    bookingWindowDays: () => readOpenBookingWindowDays(transaction, now()),
  });
}
