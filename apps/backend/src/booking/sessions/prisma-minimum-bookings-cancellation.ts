import {
  BookingCancellationCause,
  BookingState,
  SessionCancellationCause,
  SessionState,
  WaitlistClosureReason,
  type Prisma,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { restoreBookedClass } from '../commands/restore-class';
import { classCancelledNotice, holderOf, holderSelect } from './class-notices';
import { minimumNotMetTrainerNotice } from './session-start-checks';

type CheckedSession = {
  id: string;
  branchId: string;
  startsAt: Date;
  classType: { name: string };
  trainer: { account: { id: string } | null };
  bookings: {
    id: string;
    clientId: string;
    subscriptionId: string;
    subscription: { guestPasses: unknown[] };
    client: { account: { id: string } | null };
  }[];
  waitlistEntries: { client: { account: { id: string } | null } }[];
};

export const checkedSessionSelect = {
  id: true,
  branchId: true,
  state: true,
  startsAt: true,
  minimumBookingsCheckCompletedAt: true,
  classType: { select: { name: true } },
  trainer: { select: { account: { select: { id: true } } } },
  bookings: {
    where: { state: BookingState.BOOKED },
    select: {
      id: true,
      clientId: true,
      subscriptionId: true,
      subscription: { select: holderSelect },
      client: { select: { account: { select: { id: true } } } },
    },
  },
  waitlistEntries: {
    where: { closedAt: null },
    select: { client: { select: { account: { select: { id: true } } } } },
  },
} as const satisfies Prisma.SessionSelect;

// ADR-0007: below the Minimum Bookings the Session is cancelled as the system
// with the cause minimum_not_met. Every live Booking is cancelled and its
// class returned, the Waitlist closes, and the booked Clients, the waitlisted
// Clients, and the Trainer are notified, all in the caller's transaction.
export const cancelBelowMinimum = async (
  transaction: Prisma.TransactionClient,
  session: CheckedSession,
  facts: {
    now: Date;
    minimumBookings: number;
    recordNotification: NotificationRecorder;
  },
): Promise<void> => {
  const { now, recordNotification } = facts;
  await transaction.session.update({
    where: { id: session.id },
    data: {
      state: SessionState.CANCELLED,
      cancellationCause: SessionCancellationCause.MINIMUM_NOT_MET,
      cancelledAt: now,
      minimumBookingsCheckCompletedAt: now,
    },
  });

  for (const booking of session.bookings) {
    await transaction.booking.update({
      where: { id: booking.id },
      data: {
        state: BookingState.CANCELLED,
        cancelledAt: now,
        cancellationCause: BookingCancellationCause.SESSION_CANCELLED,
      },
    });
    await restoreBookedClass(transaction, {
      bookingId: booking.id,
      subscriptionId: booking.subscriptionId,
      clientId: booking.clientId,
      now,
    });
    if (booking.client.account === null) continue;
    await recordNotification(
      transaction,
      classCancelledNotice({
        accountId: booking.client.account.id,
        sessionId: session.id,
        classTypeName: session.classType.name,
        startsAt: session.startsAt,
        occurredAt: now,
        holder: holderOf(booking.subscription),
        belowMinimum: true,
      }),
    );
  }

  await transaction.waitlistEntry.updateMany({
    where: { sessionId: session.id, closedAt: null },
    data: {
      closedAt: now,
      closureReason: WaitlistClosureReason.SESSION_CANCELLED,
    },
  });
  for (const entry of session.waitlistEntries) {
    if (entry.client.account === null) continue;
    await recordNotification(
      transaction,
      classCancelledNotice({
        accountId: entry.client.account.id,
        sessionId: session.id,
        classTypeName: session.classType.name,
        startsAt: session.startsAt,
        occurredAt: now,
        holder: 'waitlist',
        belowMinimum: true,
      }),
    );
  }

  if (session.trainer.account !== null) {
    await recordNotification(
      transaction,
      minimumNotMetTrainerNotice({
        accountId: session.trainer.account.id,
        sessionId: session.id,
        classTypeName: session.classType.name,
        startsAt: session.startsAt,
        minimumBookings: facts.minimumBookings,
        bookedCount: session.bookings.length,
        occurredAt: now,
      }),
    );
  }
};
