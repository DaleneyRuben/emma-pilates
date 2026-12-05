import { findHeldSubscription } from './held-subscription';
import type { Prisma } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { decideGuestPassBooking } from '../payments/guest-pass';
import { readBookingWindowDays } from '../studio-settings/prisma-studio-settings';
import { createBooking } from './create-booking';
import {
  findApprovedFreeze,
  findNotYetStartedSubscription,
} from './eligible-subscription';
import { fundBooking } from './weekly-cap-funding';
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
    hasOverlappingBooking: (window) =>
      transaction.booking
        .findFirst({
          where: overlappingBookingWhere(window),
          select: { id: true },
        })
        .then((booking) => booking !== null),
    create: async (input) => {
      const pass = await transaction.guestPass.findFirst({
        where: {
          friendClientId: input.clientId,
          bookingId: null,
          deletedAt: null,
        },
        select: { id: true, courtesySubscriptionId: true },
      });
      const session = await transaction.session.findUniqueOrThrow({
        where: { id: input.sessionId },
        select: { startsAt: true, capacity: true },
      });
      // Only a Booking the pass itself funds spends it: a paid Plan covering
      // the same day books first (owner, 2026-11-28) and leaves it unused.
      const spendsPass =
        pass !== null && pass.courtesySubscriptionId === input.subscriptionId;
      if (spendsPass) {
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
        startsAt: session.startsAt,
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
      if (spendsPass) {
        await transaction.guestPass.update({
          where: { id: pass.id },
          data: { bookingId: booking.id },
        });
      }
      return booking;
    },
    bookingWindowDays: () => readBookingWindowDays(transaction),
    now,
  });
}
