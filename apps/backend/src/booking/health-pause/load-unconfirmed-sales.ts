import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentState,
  PurchaseIntentState,
} from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

/** A sale that began as a Purchase Intent keeps that key for good. */
export type SaleKey = { paymentId: string } | { purchaseIntentId: string };

export type UnconfirmedSale = {
  sale: SaleKey;
  soldAt: Date;
  /** As sold: no pause can edit it. */
  startsOn: Date;
};

export const saleKey = (payment: {
  id: string;
  purchaseIntentId: string | null;
}): SaleKey =>
  payment.purchaseIntentId === null
    ? { paymentId: payment.id }
    : { purchaseIntentId: payment.purchaseIntentId };

export const saleId = (sale: SaleKey): string =>
  'paymentId' in sale ? sale.paymentId : sale.purchaseIntentId;

export const soldAtOf = (payment: {
  createdAt: Date;
  purchaseIntent: { createdAt: Date } | null;
}): Date => payment.purchaseIntent?.createdAt ?? payment.createdAt;

/** Transfers in review and purchases still open: not a plan yet. */
export const loadUnconfirmedSales = async (
  transaction: Transaction,
  clientId: string,
  now: Date,
): Promise<UnconfirmedSale[]> => {
  const [payments, intents] = await Promise.all([
    transaction.payment.findMany({
      where: { clientId, state: PaymentState.PENDING, kind: 'PLAN' },
      select: {
        id: true,
        purchaseIntentId: true,
        startsOn: true,
        createdAt: true,
        purchaseIntent: { select: { createdAt: true } },
      },
    }),
    transaction.purchaseIntent.findMany({
      where: {
        clientId,
        state: PurchaseIntentState.OPEN,
        expiresAt: { gt: now },
      },
      select: { id: true, startsOn: true, createdAt: true },
    }),
  ]);
  return [
    ...payments.map((payment) => ({
      startsOn: payment.startsOn,
      soldAt: soldAtOf(payment),
      sale: saleKey(payment),
    })),
    ...intents.map((intent) => ({
      startsOn: intent.startsOn,
      soldAt: intent.createdAt,
      sale: { purchaseIntentId: intent.id },
    })),
  ];
};
