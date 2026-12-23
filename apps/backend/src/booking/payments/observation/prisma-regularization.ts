import { readBookingOpening } from '../../studio-settings/booking-opening';
import type { Prisma, PrismaClient } from '../../../generated/prisma/client';
import {
  ImageAssetPurpose,
  ImageAssetState,
} from '../../../generated/prisma/client';
import { retrySerializable } from '../../../database/retry-serializable';
import {
  recordNotification as defaultNotificationRecorder,
  settleReviewNotices,
  type NotificationRecorder,
} from '../../../notifications/prisma-notification-store';
import type { AuditActor } from '../../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { PaymentRuleError } from '../payment-errors';
import { notifyPaymentSubmitted } from '../payment-submitted-notice';
import { scheduleReceiptDeletion } from '../purchase-intent-settlement';
import { ObservationError } from './observation-errors';
import { clientAccountOf, recordObservationAudit } from './prisma-observation';

type Transaction = Prisma.TransactionClient;

export type SubmittedRegularization = {
  paymentId: string;
  regularizationId: string;
  state: 'pending';
  submittedAt: Date;
};

export const regularizationKey = (regularizationId: string): string =>
  `payment-regularization:${regularizationId}`;

const liveObservation = (transaction: Transaction, paymentId: string) =>
  transaction.paymentObservation.findFirst({
    where: { paymentId, endedAt: null },
    select: {
      id: true,
      payment: { select: { clientId: true, planNameSnapshot: true } },
      regularizations: {
        where: { state: 'pending' },
        select: { id: true, receiptImageAssetId: true, submittedAt: true },
      },
    },
  });

// Booking ADR-0015: the Client sends a new receipt for her observed Payment,
// and the Administrator approves it, lifting the hold, or rejects it.
export const createPrismaRegularization = (
  prisma: PrismaClient,
  dependencies: { recordNotification?: NotificationRecorder } = {},
) => {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;
  const serializable = <Result>(
    work: (transaction: Transaction) => Promise<Result>,
  ): Promise<Result> =>
    retrySerializable(() =>
      prisma.$transaction(work, { isolationLevel: 'Serializable' }),
    );

  const submit = (input: {
    paymentId: string;
    imageAssetId: string;
    principal: AuthenticatedPrincipal;
    now: Date;
  }): Promise<SubmittedRegularization> =>
    serializable(async (transaction) => {
      const clientId =
        input.principal.identity.kind === 'client'
          ? input.principal.identity.clientId
          : null;
      const payment = await transaction.payment.findUnique({
        where: { id: input.paymentId },
        select: { clientId: true },
      });
      if (payment === null || payment.clientId !== clientId) {
        throw new ObservationError('payment_not_found');
      }
      const observation = await liveObservation(transaction, input.paymentId);
      if (observation === null) {
        throw new ObservationError('payment_not_observed');
      }
      const pending = observation.regularizations[0];
      if (pending !== undefined) {
        if (pending.receiptImageAssetId !== input.imageAssetId) {
          throw new ObservationError('regularization_pending_exists');
        }
        return {
          paymentId: input.paymentId,
          regularizationId: pending.id,
          state: 'pending',
          submittedAt: pending.submittedAt,
        };
      }
      const asset = await transaction.imageAsset.findUnique({
        where: { id: input.imageAssetId },
        select: { ownerAccountId: true, purpose: true, state: true },
      });
      if (
        asset === null ||
        asset.ownerAccountId !== input.principal.accountId ||
        asset.purpose !== ImageAssetPurpose.TRANSFER_RECEIPT
      ) {
        throw new PaymentRuleError(
          'payment_receipt_invalid_owner',
          'Receipt does not belong to this Account',
        );
      }
      if (asset.state !== ImageAssetState.READY) {
        throw new PaymentRuleError(
          'payment_receipt_not_ready',
          'Receipt is not ready',
        );
      }
      await transaction.imageAsset.update({
        where: { id: input.imageAssetId },
        data: {
          state: ImageAssetState.ATTACHED,
          attachedAt: input.now,
          deletionDueAt: null,
        },
      });
      const created = await transaction.paymentRegularization.create({
        data: {
          observationId: observation.id,
          receiptImageAssetId: input.imageAssetId,
          submittedByAccountId: input.principal.accountId,
          submittedAt: input.now,
          state: 'pending',
        },
        select: { id: true },
      });
      await recordObservationAudit(transaction, {
        actionCode: 'payment.regularization_submitted',
        actor: {
          accountId: input.principal.accountId,
          role: null,
          impersonationId: null,
        },
        paymentId: input.paymentId,
        now: input.now,
        metadata: {
          clientId: payment.clientId,
          observationId: observation.id,
          regularizationId: created.id,
        },
      });
      await notifyPaymentSubmitted(transaction, recordNotification, {
        paymentId: input.paymentId,
        now: input.now,
        businessEventKey: regularizationKey(created.id),
      });
      return {
        paymentId: input.paymentId,
        regularizationId: created.id,
        state: 'pending',
        submittedAt: input.now,
      };
    });

  const decide = (
    input: { paymentId: string; actor: AuditActor; now: Date },
    decision: { approved: true } | { approved: false; reason: string },
  ): Promise<void> =>
    serializable(async (transaction) => {
      const observation = await liveObservation(transaction, input.paymentId);
      const pending = observation?.regularizations[0];
      if (observation === null || pending === undefined) {
        throw new ObservationError('regularization_not_pending');
      }
      await transaction.paymentRegularization.update({
        where: { id: pending.id },
        data: decision.approved
          ? {
              state: 'approved',
              decidedByAccountId: input.actor.accountId,
              decidedAt: input.now,
            }
          : {
              state: 'rejected',
              decidedByAccountId: input.actor.accountId,
              decidedAt: input.now,
              rejectionReason: decision.reason,
            },
      });
      if (decision.approved) {
        await transaction.paymentObservation.update({
          where: { id: observation.id },
          data: {
            endedAt: input.now,
            endedByAccountId: input.actor.accountId,
            endCause: 'regularized',
          },
        });
      }
      await scheduleReceiptDeletion(
        transaction,
        pending.receiptImageAssetId,
        input.now,
        true,
      );
      await settleReviewNotices(transaction, {
        businessEventKey: regularizationKey(pending.id),
        settledAt: input.now,
      });
      await recordObservationAudit(transaction, {
        actionCode: decision.approved
          ? 'payment.regularization_approved'
          : 'payment.regularization_rejected',
        actor: input.actor,
        paymentId: input.paymentId,
        now: input.now,
        metadata: {
          clientId: observation.payment.clientId,
          observationId: observation.id,
          regularizationId: pending.id,
          ...(decision.approved ? {} : { reason: decision.reason }),
        },
      });
      const accountId = await clientAccountOf(
        transaction,
        observation.payment.clientId,
      );
      if (accountId === null) return;
      if (decision.approved) {
        // Before booking opens (booking ADR-0022) there is nothing to book.
        const bookingOpen = (await readBookingOpening(transaction, input.now))
          .open;
        await recordNotification(transaction, {
          accountId,
          category: 'subscription_payment',
          type: 'payment_regularized',
          businessEventKey: `payment-regularized:${pending.id}`,
          title: 'Pago confirmado',
          message: `Confirmamos tu pago del plan ${observation.payment.planNameSnapshot}.${bookingOpen ? ' Ya puedes volver a reservar.' : ''}`,
          destination: { type: 'subscription', id: null },
          occurredAt: input.now,
        });
        return;
      }
      const sentence = decision.reason.endsWith('.')
        ? decision.reason
        : `${decision.reason}.`;
      await recordNotification(transaction, {
        accountId,
        category: 'subscription_payment',
        type: 'payment_regularization_rejected',
        businessEventKey: `payment-regularization-rejected:${pending.id}`,
        title: 'Comprobante rechazado',
        message: `Tu comprobante fue rechazado: ${sentence} Sube uno nuevo para regularizar tu pago.`,
        destination: { type: 'payment', id: input.paymentId },
        occurredAt: input.now,
      });
    });

  return {
    submit,
    approve: (input: { paymentId: string; actor: AuditActor; now: Date }) =>
      decide(input, { approved: true }),
    reject: (input: {
      paymentId: string;
      reason: string;
      actor: AuditActor;
      now: Date;
    }) => decide(input, { approved: false, reason: input.reason }),
  };
};
