import { findHeldSubscription } from './held-subscription';
import type { Prisma } from '../../generated/prisma/client';
import { WaitlistClosureReason } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import {
  holderOf,
  holderSelect,
  waitlistPlaceNotice,
} from '../sessions/class-notices';
import { readCancellationWindowMinutes } from '../studio-settings/prisma-studio-settings';
import { promoteWaitlist } from './promote-waitlist';
import {
  findApprovedFreeze,
  findCoveringSubscription,
} from './eligible-subscription';
import { fundBooking } from './fund-booking';
import { readBookingOpening } from '../studio-settings/booking-opening';
import { overlappingBookingWhere } from './overlapping-booking';
import { spendGuestPass, wouldSpendGuestPass } from './spend-guest-pass';

export type WaitlistPromotionDependencies = {
  now: () => Date;
  recordNotification: NotificationRecorder;
};

export const loadSession = async (
  transaction: Prisma.TransactionClient,
  sessionId: string,
) => {
  const session = await transaction.session.findUnique({
    where: { id: sessionId },
    select: {
      id: true,
      branchId: true,
      startsAt: true,
      endsAt: true,
      capacity: true,
      state: true,
    },
  });

  return session === null
    ? null
    : {
        ...session,
        state: session.state.toLowerCase() as 'scheduled' | 'cancelled',
      };
};

// Promotes the oldest eligible Waitlist entries into a Session's free seats,
// inside the caller's Serializable transaction.
export const promoteWaitlistInTransaction = async (
  transaction: Prisma.TransactionClient,
  sessionId: string,
  { now, recordNotification }: WaitlistPromotionDependencies,
): Promise<{ entryId: string; bookingId: string }[]> => {
  // Nobody gets a class before booking opens (booking ADR-0022).
  if (!(await readBookingOpening(transaction, now())).open) return [];
  return promoteWaitlist(
    { sessionId },
    {
      loadSession: (id) => loadSession(transaction, id),
      countLiveBookings: (id) =>
        transaction.booking.count({
          where: { sessionId: id, state: 'BOOKED' },
        }),
      loadActiveEntries: (id) =>
        transaction.waitlistEntry.findMany({
          where: { sessionId: id, closedAt: null },
          select: {
            id: true,
            clientId: true,
            joinedByAccountId: true,
          },
          orderBy: [{ joinedAt: 'asc' }, { id: 'asc' }],
        }),
      findApprovedFreeze: ({ clientId, onDate }) =>
        findApprovedFreeze(transaction, { clientId, onDate }),
      findHeldSubscription: ({ clientId, onDate }) =>
        findHeldSubscription(transaction, { clientId, onDate }),
      findEligibleSubscription: async ({ clientId, onDate }) => {
        const subscription = await findCoveringSubscription(transaction, {
          clientId,
          onDate,
          needsAllowance: true,
        });
        if (subscription === null) return null;
        return {
          id: subscription.id,
          spendsGuestPass: await wouldSpendGuestPass(transaction, {
            clientId,
            subscriptionId: subscription.id,
          }),
        };
      },
      hasOverlappingBooking: (window) =>
        transaction.booking
          .findFirst({
            where: overlappingBookingWhere(window),
            select: { id: true },
          })
          .then((booking) => booking !== null),
      createBooking: async (input) => {
        const booking = await fundBooking(transaction, {
          subscriptionId: input.subscriptionId,
          clientId: input.clientId,
          authorAccountId: input.createdByAccountId,
          now: now(),
          createBooking: () =>
            transaction.booking.create({ data: input, select: { id: true } }),
        });
        if (booking === null) throw new Error('No eligible Subscription');
        await spendGuestPass(transaction, { ...input, bookingId: booking.id });
        return booking;
      },
      closeAsPromoted: async ({ entryId, bookingId }) => {
        const closedAt = new Date();
        await transaction.waitlistEntry.update({
          where: { id: entryId },
          data: {
            closedAt,
            closureReason: WaitlistClosureReason.PROMOTED,
            promotedBookingId: bookingId,
          },
        });
        const promoted = await transaction.booking.findUniqueOrThrow({
          where: { id: bookingId },
          select: {
            client: { select: { account: { select: { id: true } } } },
            subscription: { select: holderSelect },
            session: {
              select: { startsAt: true, classType: { select: { name: true } } },
            },
          },
        });
        if (promoted.client.account !== null) {
          await recordNotification(
            transaction,
            waitlistPlaceNotice({
              accountId: promoted.client.account.id,
              waitlistEntryId: entryId,
              bookingId,
              classTypeName: promoted.session.classType.name,
              startsAt: promoted.session.startsAt,
              now: now(),
              occurredAt: closedAt,
              cancellationWindowMinutes:
                await readCancellationWindowMinutes(transaction),
              holder: holderOf(promoted.subscription),
            }),
          );
        }
      },
      now,
    },
  );
};
