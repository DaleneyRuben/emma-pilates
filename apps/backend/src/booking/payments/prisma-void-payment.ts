import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  BookingCancellationCause,
  BookingState,
  PaymentMethod,
  PaymentState,
  SessionState,
} from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { retrySerializable } from '../../database/retry-serializable';
import { closureScope } from '../account-closure/closure-scope';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';
import { settleResolvedNotices } from '../../notifications/resolved-notices';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import {
  handBackCarriedPauses,
  settleHandedBackEnds,
} from './hand-back-pauses';
import {
  cancelClassesLeftOutside,
  endPausesOfVoidedPlan,
} from './end-pauses-with-voided-plan';
import { givePaidDaysBack, readPaidDays } from './paid-days-of-client';
import {
  recoverFounderLostByCut,
  restorePlansCutBySale,
} from './restore-cut-plan';
import { returnMovedClasses } from './return-moved-classes';
import { VoidSaleError, type VoidedSale } from './void-sale';
import { reverseWhatTheSaleGranted } from './void-reversals';

type Transaction = Prisma.TransactionClient;

// A void corrects a mistake: the Subscription stops covering today, future
// Bookings are cancelled, and Attendance already taken stays (ADR-0012).
export const createPrismaVoidPayment = (
  prisma: PrismaClient,
  dependencies: { recordNotification?: NotificationRecorder } = {},
) => {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;

  const voidPayment = async (input: {
    paymentId: string;
    reason: string;
    actor: AuditActor;
    now: Date;
  }): Promise<VoidedSale> =>
    retrySerializable(() =>
      prisma.$transaction(
        (transaction) => voidInTransaction(transaction, input),
        { isolationLevel: 'Serializable' },
      ),
    );

  const voidInTransaction = async (
    transaction: Transaction,
    input: {
      paymentId: string;
      reason: string;
      actor: AuditActor;
      now: Date;
    },
  ): Promise<VoidedSale> => {
    const payment = await transaction.payment.findUnique({
      where: { id: input.paymentId },
      select: {
        id: true,
        clientId: true,
        state: true,
        method: true,
        amountDueCentavos: true,
        planNameSnapshot: true,
        client: { select: { account: { select: { id: true } } } },
        subscription: { select: { id: true, endsOn: true } },
      },
    });
    if (payment === null) {
      throw new VoidSaleError('payment_not_found');
    }
    if (payment.state === PaymentState.VOIDED) {
      throw new VoidSaleError('payment_already_voided');
    }
    if (
      payment.state !== PaymentState.CONFIRMED ||
      payment.subscription === null
    ) {
      throw new VoidSaleError('payment_not_voidable');
    }

    const voided = {
      clientId: payment.clientId,
      subscriptionId: payment.subscription.id,
      actor: input.actor,
      now: input.now,
    };
    const paidDays = await readPaidDays(transaction, payment.clientId);
    // Before her pauses end with the plan: those it took from another go back.
    const sale = { ...voided, paymentId: payment.id };
    await handBackCarriedPauses(transaction, sale, 'before');
    const ended = await endPausesOfVoidedPlan(transaction, voided);
    await handBackCarriedPauses(transaction, sale, 'after');
    const endsOn = addCivilDays(boliviaDate(input.now), -1);
    await transaction.payment.update({
      where: { id: payment.id },
      data: {
        state: PaymentState.VOIDED,
        voidedAt: input.now,
        voidedByAccountId: input.actor.accountId,
        voidReason: input.reason,
      },
    });
    await settleResolvedNotices(
      transaction,
      ['sale_mistake_reported'],
      input.now,
    );
    await transaction.subscription.update({
      where: { id: payment.subscription.id },
      data: { endsOn, endedByVoid: true },
    });
    // First: what follows asks which plans she still has.
    const cutPlans = await restorePlansCutBySale(transaction, sale);
    const moved = await givePaidDaysBack(
      transaction,
      { ...voided, voiding: payment.id },
      paidDays,
    );
    await settleHandedBackEnds(transaction, voided);
    if (ended || moved) {
      await cancelClassesLeftOutside(transaction, recordNotification, voided);
    }
    await returnMovedClasses(transaction, {
      clientId: payment.clientId,
      paymentId: payment.id,
      actor: input.actor,
      now: input.now,
    });
    await reverseWhatTheSaleGranted(transaction, {
      paymentId: payment.id,
      clientId: payment.clientId,
      subscriptionId: payment.subscription.id,
      previousEndsOn: payment.subscription.endsOn,
      actor: input.actor,
      now: input.now,
    });

    const future = await transaction.booking.findMany({
      where: {
        subscriptionId: payment.subscription.id,
        ...closureScope.futureBookings(payment.clientId, input.now),
      },
      select: { id: true, sessionId: true },
    });
    if (future.length > 0) {
      await transaction.booking.updateMany({
        where: { id: { in: future.map(({ id }) => id) } },
        data: {
          state: BookingState.CANCELLED,
          cancelledAt: input.now,
          cancelledByAccountId: input.actor.accountId,
          cancellationCause: BookingCancellationCause.PAYMENT_VOIDED,
        },
      });
    }
    const sessionIds = [...new Set(future.map(({ sessionId }) => sessionId))];
    for (const sessionId of sessionIds) {
      const session = await transaction.session.findUnique({
        where: { id: sessionId },
        select: { state: true },
      });
      if (session?.state !== SessionState.SCHEDULED) continue;
      await promoteWaitlistInTransaction(transaction, sessionId, {
        now: () => input.now,
        recordNotification,
      });
    }

    await recoverFounderLostByCut(
      transaction,
      recordNotification,
      { ...voided, paymentId: payment.id },
      cutPlans,
    );

    await transaction.auditRecord.create({
      data: {
        actionCode: 'payment.voided',
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: input.actor.accountId,
        actorRole: input.actor.role,
        impersonationId: input.actor.impersonationId,
        targetType: 'payment',
        targetId: payment.id,
        correlationId: payment.id,
        occurredAt: input.now,
        metadata: {
          clientId: payment.clientId,
          reason: input.reason,
          method: payment.method.toLowerCase(),
          amountDueCentavos: payment.amountDueCentavos,
          previousEndsOn: payment.subscription.endsOn
            .toISOString()
            .slice(0, 10),
          endsOn: endsOn.toISOString().slice(0, 10),
          cancelledBookings: future.length,
        },
      },
    });

    // Booking ADR-0015: a void ends the sale's Observation, and the Client
    // hears of it without the reason, which stays with the studio.
    await transaction.paymentObservation.updateMany({
      where: { paymentId: payment.id, endedAt: null },
      data: {
        endedAt: input.now,
        endedByAccountId: input.actor.accountId,
        endCause: 'voided',
      },
    });
    const accountId = payment.client.account?.id;
    if (accountId !== undefined && payment.method !== PaymentMethod.COURTESY) {
      await recordNotification(transaction, {
        accountId,
        category: 'subscription_payment',
        type: 'purchase_voided',
        businessEventKey: `payment-voided:${payment.id}`,
        // BG-2 (board C19): one short line; her classes only when one went.
        title: 'Compra anulada',
        message:
          future.length === 0
            ? `Anulamos tu ${payment.planNameSnapshot}.`
            : `Anulamos tu ${payment.planNameSnapshot} y tus reservas desde hoy.`,
        destination: { type: 'subscription', id: null },
        occurredAt: input.now,
      });
    }

    return {
      paymentId: payment.id,
      state: 'voided',
      voidReason: input.reason,
      cancelledBookings: future.length,
    };
  };

  return { voidPayment };
};
