import { findHeldSubscription } from './held-subscription';
import type { Prisma } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { decideGuestPassBooking } from '../payments/guest-pass';
import { readOpenBookingWindowDays } from './open-booking-window';
import { createBooking } from './create-booking';
import {
  findApprovedFreeze,
  findNotYetStartedSubscription,
} from './eligible-subscription';
import { findPlanEndBefore } from './no-eligible-subscription';
import { fundBooking } from './fund-booking';
import { spendGuestPass, wouldSpendGuestPass } from './spend-guest-pass';
import { findSubscriptionForBooking } from './subscription-for-booking';
import { loadSession } from './waitlist-promotion';
import { overlappingBookingWhere } from './overlapping-booking';

export function executeCreate(
  transaction: Prisma.TransactionClient,
  command: { sessionId: string; clientId?: string },
  principal: AuthenticatedPrincipal,
  now: () => Date,
): Promise<{ id: string }> {
  return createBooking(command, {
    principal,
    loadSession: (sessionId) => loadSession(transaction, sessionId),
    countLiveBookings: (sessionId) =>
      transaction.booking.count({
        where: { sessionId, state: 'BOOKED' },
      }),
    findEligibleSubscription: ({ clientId, onDate }) =>
      findSubscriptionForBooking(transaction, {
        clientId,
        onDate,
        needsAllowance: true,
      }),
    findApprovedFreeze: ({ clientId, onDate }) =>
      findApprovedFreeze(transaction, { clientId, onDate }),
    findHeldSubscription: ({ clientId, onDate }) =>
      findHeldSubscription(transaction, { clientId, onDate }),
    findNotYetStartedSubscription: ({ clientId, onDate }) =>
      findNotYetStartedSubscription(transaction, { clientId, onDate }),
    findPlanEndBefore: ({ clientId, onDate }) =>
      findPlanEndBefore(transaction, { clientId, onDate, now: now() }),
    hasOverlappingBooking: (window) =>
      transaction.booking
        .findFirst({
          where: overlappingBookingWhere(window),
          select: { id: true },
        })
        .then((booking) => booking !== null),
    create: async (input) => {
      const session = await transaction.session.findUniqueOrThrow({
        where: { id: input.sessionId },
        select: { startsAt: true, capacity: true },
      });
      if (await wouldSpendGuestPass(transaction, input)) {
        const taken = await transaction.booking.count({
          where: { sessionId: input.sessionId, state: 'BOOKED' },
        });
        const decision = decideGuestPassBooking({
          placesLeft: session.capacity - taken,
          guestPassesAlreadyUsed: 0,
        });
        if (decision !== null) throw new Error(decision.code);
      }

      const booking = await fundBooking(transaction, {
        subscriptionId: input.subscriptionId,
        clientId: input.clientId,
        authorAccountId: input.createdByAccountId,
        now: now(),
        createBooking: () =>
          transaction.booking.create({ data: input, select: { id: true } }),
      });
      if (booking === null) {
        const spent = await transaction.guestPass.findFirst({
          where: {
            friendClientId: input.clientId,
            bookingId: { not: null },
            deletedAt: null,
          },
          select: { id: true },
        });
        throw new Error(
          spent === null
            ? 'No eligible Subscription'
            : 'guest_pass_already_used',
        );
      }
      await spendGuestPass(transaction, { ...input, bookingId: booking.id });
      return booking;
    },
    bookingWindowDays: () => readOpenBookingWindowDays(transaction, now()),
    now,
  });
}
