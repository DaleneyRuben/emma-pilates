import type { Prisma } from '../../generated/prisma/client';
import { PaymentMethod, PaymentState } from '../../generated/prisma/client';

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
