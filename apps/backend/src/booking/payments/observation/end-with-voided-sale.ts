import type { Prisma } from '../../../generated/prisma/client';
import { settleReviewNotices } from '../../../notifications/prisma-notification-store';
import type { AuditActor } from '../../../system-identity/authentication/audit-actor';
import { scheduleReceiptDeletion } from '../purchase-intent-settlement';
import { recordObservationAudit } from './prisma-observation';
import { liveObservation, regularizationKey } from './prisma-regularization';

const voidedReceiptReason = 'Venta anulada';

/**
 * Booking ADR-0015: a void ends the sale's Observation, with the new receipt
 * still waiting for a decision. The Client only hears «Compra anulada»: a
 * rejection would ask her for another receipt.
 */
export const endObservationWithVoidedSale = async (
  transaction: Prisma.TransactionClient,
  input: { paymentId: string; actor: AuditActor; now: Date },
): Promise<void> => {
  const observation = await liveObservation(transaction, input.paymentId);
  if (observation === null) return;
  for (const pending of observation.regularizations) {
    await transaction.paymentRegularization.update({
      where: { id: pending.id },
      data: {
        state: 'rejected',
        decidedByAccountId: input.actor.accountId,
        decidedAt: input.now,
        rejectionReason: voidedReceiptReason,
      },
    });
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
      actionCode: 'payment.regularization_rejected',
      actor: input.actor,
      paymentId: input.paymentId,
      now: input.now,
      metadata: {
        clientId: observation.payment.clientId,
        observationId: observation.id,
        regularizationId: pending.id,
        reason: voidedReceiptReason,
      },
    });
  }
  await transaction.paymentObservation.update({
    where: { id: observation.id },
    data: {
      endedAt: input.now,
      endedByAccountId: input.actor.accountId,
      endCause: 'voided',
    },
  });
};
