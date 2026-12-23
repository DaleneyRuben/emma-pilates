import type { Prisma } from '../../../generated/prisma/client';
import {
  PurchaseIntentState,
  type CreditLedgerActorKind,
} from '../../../generated/prisma/client';
import {
  keepFounderPlace,
  releaseFounderReservationOf,
} from '../founder-reservation';
import { lockBuyer } from '../lock-buyer';
import {
  scheduleReceiptDeletion,
  settleReservation,
} from '../purchase-intent-settlement';

export type ReleasedPurchaseIntent = {
  clientId: string;
  hadReceipt: boolean;
  founderPlaceReleased: boolean;
};

// Ends a purchase that was never sent, at its deadline or by hand: its
// founder place, its photo and any old Credit go back. Null when it is no
// longer open, so it gives nothing back twice. Runs in a sale transaction
// (ADR-0117).
export const releasePurchaseIntent = async (
  transaction: Prisma.TransactionClient,
  input: {
    purchaseIntentId: string;
    now: Date;
    actor: { kind: CreditLedgerActorKind; accountId: string | null };
    /** She closes it to choose another Plan: kept until its first deadline. */
    keepFounderPlace?: boolean;
  },
): Promise<ReleasedPurchaseIntent | null> => {
  const { purchaseIntentId, now, actor } = input;
  const intent = await transaction.purchaseIntent.findUnique({
    where: { id: purchaseIntentId },
    select: { clientId: true, state: true, receiptImageAssetId: true },
  });
  if (intent === null || intent.state !== PurchaseIntentState.OPEN) {
    return null;
  }
  await lockBuyer(transaction, { clientId: intent.clientId, now });
  await transaction.purchaseIntent.update({
    where: { id: purchaseIntentId },
    data: { state: PurchaseIntentState.EXPIRED, expiredAt: now },
  });
  await settleReservation(transaction, {
    purchaseIntentId,
    outcome: 'released',
    now,
    actor,
    correlationId: purchaseIntentId,
  });
  const kept =
    input.keepFounderPlace === true &&
    (await keepFounderPlace(transaction, {
      clientId: intent.clientId,
      purchaseIntentId,
      now,
    }));
  const places = kept
    ? { count: 0 }
    : await releaseFounderReservationOf(transaction, { purchaseIntentId, now });
  await scheduleReceiptDeletion(
    transaction,
    intent.receiptImageAssetId,
    now,
    false,
  );
  return {
    clientId: intent.clientId,
    hadReceipt: intent.receiptImageAssetId !== null,
    founderPlaceReleased: places.count > 0,
  };
};
