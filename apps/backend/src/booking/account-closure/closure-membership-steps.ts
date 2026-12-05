import type { Prisma } from '../../generated/prisma/client';
import {
  CreditLedgerActorKind,
  PurchaseIntentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import {
  scheduleReceiptDeletion,
  settleReservation,
} from '../payments/purchase-intent-settlement';
import { releaseFounderReservationOf } from '../payments/founder-reservation';
import type { ClosureTransaction } from './close-client-account';
import { closureScope } from './closure-scope';

type Steps = Pick<
  ClosureTransaction,
  'hasPendingTransferPayment' | 'releaseOpenPurchaseIntent' | 'endSubscription'
>;

// The Payment and Subscription steps of Account closure (G3, G5). Credit is
// retired (booking ADR-0009), so closure forfeits none.
export const createMembershipSteps = (
  transaction: Prisma.TransactionClient,
): Steps => ({
  // Booking ADR-0015: a new receipt for an observed sale waits for a
  // decision too.
  hasPendingTransferPayment: async (clientId) =>
    (await transaction.payment.count({
      where: closureScope.pendingPayments(clientId),
    })) > 0 ||
    (await transaction.paymentRegularization.count({
      where: { state: 'pending', observation: { payment: { clientId } } },
    })) > 0,

  // An open Intent may hold an uploaded receipt (and, from before PAY-005,
  // Credit); both go back the way the expiry job returns them.
  releaseOpenPurchaseIntent: async ({ clientId, accountId, occurredAt }) => {
    const intent = await transaction.purchaseIntent.findFirst({
      where: { clientId, state: PurchaseIntentState.OPEN },
      select: { id: true, receiptImageAssetId: true },
    });
    if (intent === null) return false;
    await transaction.purchaseIntent.update({
      where: { id: intent.id },
      data: { state: PurchaseIntentState.EXPIRED, expiredAt: occurredAt },
    });
    await settleReservation(transaction, {
      purchaseIntentId: intent.id,
      outcome: 'released',
      now: occurredAt,
      actor: { kind: CreditLedgerActorKind.ACCOUNT, accountId },
      correlationId: intent.id,
    });
    await scheduleReceiptDeletion(
      transaction,
      intent.receiptImageAssetId,
      occurredAt,
      false,
    );
    await releaseFounderReservationOf(transaction, {
      purchaseIntentId: intent.id,
      now: occurredAt,
    });
    return true;
  },

  // No refund and no class returned: the remaining allowance stays on the
  // row as history. A Plan already paid that has not started ends too
  // (walkthrough n.º 78); the forfeited count stays the current Plan's.
  endSubscription: async ({ clientId, occurredAt }) => {
    const active = await transaction.subscription.findMany({
      where: { clientId, state: SubscriptionState.ACTIVE },
      orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
      select: { id: true, remainingClassAllowance: true },
    });
    if (active.length === 0) return null;
    await transaction.subscription.updateMany({
      where: { id: { in: active.map(({ id }) => id) } },
      data: { state: SubscriptionState.EXPIRED, expiredAt: occurredAt },
    });
    return { forfeitedClasses: active[0].remainingClassAllowance };
  },
});
