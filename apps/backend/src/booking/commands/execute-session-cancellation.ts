import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  BookingCancellationCause,
  BookingState,
  SessionCancellationCause,
  SessionState,
  WaitlistClosureReason,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import type { SessionCancellationResult } from './cancel-session';
import {
  classCancelledNotice,
  holderOf,
  holderSelect,
  type CancelledClassHolder,
} from '../sessions/class-notices';
import { restoreBookedClass } from './restore-class';
import { findUnreachedClients } from './unreached-clients';

type SessionToCancel = {
  sessionId: string;
  cancelledByAccountId: string;
  audit: AuditActor;
};

// Cancels every live Booking as session_cancelled, refunds one unit to each
// Subscription, closes the active waitlist and audits. Whoever calls it tells
// the people it answers with.
export async function cancelSessionQuietly(
  transaction: Prisma.TransactionClient,
  input: SessionToCancel,
  now: Date,
) {
  const session = await transaction.session.findUniqueOrThrow({
    where: { id: input.sessionId },
    select: {
      id: true,
      branchId: true,
      startsAt: true,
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
        select: {
          id: true,
          clientId: true,
          client: { select: { account: { select: { id: true } } } },
        },
      },
    },
  });

  const cancelled = await transaction.session.updateMany({
    where: { id: session.id, state: SessionState.SCHEDULED },
    data: {
      state: SessionState.CANCELLED,
      cancellationCause: SessionCancellationCause.NO_SUBSTITUTE_TRAINER,
      cancelledAt: now,
      cancelledByAccountId: input.cancelledByAccountId,
    },
  });
  if (cancelled.count !== 1) {
    throw new Error('Session is not cancellable');
  }

  for (const booking of session.bookings) {
    await transaction.booking.update({
      where: { id: booking.id },
      data: {
        state: BookingState.CANCELLED,
        cancelledAt: now,
        cancelledByAccountId: input.cancelledByAccountId,
        cancellationCause: BookingCancellationCause.SESSION_CANCELLED,
      },
    });
    await restoreBookedClass(transaction, {
      bookingId: booking.id,
      subscriptionId: booking.subscriptionId,
      clientId: booking.clientId,
      now,
    });
  }

  await transaction.waitlistEntry.updateMany({
    where: { sessionId: session.id, closedAt: null },
    data: {
      closedAt: now,
      closureReason: WaitlistClosureReason.SESSION_CANCELLED,
    },
  });
  await transaction.auditRecord.create({
    data: {
      actionCode: 'session.cancelled',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: input.audit.accountId,
      actorRole: input.audit.role,
      impersonationId: input.audit.impersonationId,
      targetType: 'session',
      targetId: session.id,
      branchId: session.branchId,
      correlationId: session.id,
      occurredAt: now,
      metadata: {
        cause: 'no_substitute_trainer',
        cancelledBookings: session.bookings.length,
        closedWaitlistEntries: session.waitlistEntries.length,
      },
    },
  });

  return session;
}

// The same, telling the booked and queued Clients plus the assigned Trainer.
export async function executeSessionCancellation(
  transaction: Prisma.TransactionClient,
  input: SessionToCancel,
  dependencies: {
    now: () => Date;
    recordNotification: NotificationRecorder;
  },
): Promise<SessionCancellationResult> {
  const now = dependencies.now();
  const session = await cancelSessionQuietly(transaction, input, now);

  const notifyClient = (accountId: string, holder: CancelledClassHolder) =>
    dependencies.recordNotification(
      transaction,
      classCancelledNotice({
        accountId,
        sessionId: session.id,
        classTypeName: session.classType.name,
        startsAt: session.startsAt,
        occurredAt: now,
        holder,
        belowMinimum: false,
      }),
    );

  for (const booking of session.bookings) {
    if (booking.client.account !== null) {
      await notifyClient(
        booking.client.account.id,
        holderOf(booking.subscription),
      );
    }
  }
  for (const entry of session.waitlistEntries) {
    if (entry.client.account !== null) {
      await notifyClient(entry.client.account.id, 'waitlist');
    }
  }
  if (session.trainer.account !== null) {
    await dependencies.recordNotification(transaction, {
      accountId: session.trainer.account.id,
      category: 'booking_schedule',
      type: 'session_cancelled',
      businessEventKey: `session-cancelled:${session.id}`,
      title: 'Clase cancelada',
      message: `Tu clase de ${session.classType.name} fue cancelada por administración.`,
      destination: { type: 'session', id: session.id },
      occurredAt: now,
    });
  }

  return {
    affectedBookings: session.bookings.length,
    unreachedClients: await findUnreachedClients(transaction, {
      sessionId: session.id,
      at: now,
    }),
  };
}
