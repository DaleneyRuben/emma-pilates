import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

/** A sale at a price: a courtesy and a Guest Pass are not one. */
export const realPaymentWhere = {
  method: { not: PaymentMethod.COURTESY },
  planPriceCentavos: { gt: 0 },
} satisfies Prisma.PaymentWhereInput;

/** One of those that nobody voided. */
export const standingSaleWhere = {
  ...realPaymentWhere,
  state: PaymentState.CONFIRMED,
} satisfies Prisma.PaymentWhereInput;

/** What a friend buys for her host to win a class: a Plan, no Evaluation. */
export const planBoughtWhere = {
  ...realPaymentWhere,
  kind: PaymentKind.PLAN,
} satisfies Prisma.PaymentWhereInput;

/** The same, still standing. */
export const standingPlanWhere = {
  ...standingSaleWhere,
  kind: PaymentKind.PLAN,
} satisfies Prisma.PaymentWhereInput;

// The first real Payment of the Client's life, excluding the one being
// confirmed. A retry finds it already confirmed and applies nothing.
export const hasEarlierRealPayment = async (
  transaction: Transaction,
  input: { clientId: string; paymentId?: string },
): Promise<boolean> => {
  const earlier = await transaction.payment.findFirst({
    where: {
      clientId: input.clientId,
      ...(input.paymentId === undefined
        ? {}
        : { id: { not: input.paymentId } }),
      ...standingSaleWhere,
    },
    select: { id: true },
  });
  return earlier !== null;
};
