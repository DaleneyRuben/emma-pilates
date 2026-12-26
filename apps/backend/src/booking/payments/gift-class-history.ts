import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import { singleClassAllowance } from './founder-membership';

type Transaction = Prisma.TransactionClient;

/**
 * A sale at a price: a courtesy and a Guest Pass are not one, and neither is
 * an Evaluation (owner, 2026-12-24).
 */
export const realPaymentWhere = {
  kind: PaymentKind.PLAN,
  method: { not: PaymentMethod.COURTESY },
  planPriceCentavos: { gt: 0 },
} satisfies Prisma.PaymentWhereInput;

/** One of those that nobody voided. */
export const standingSaleWhere = {
  ...realPaymentWhere,
  state: PaymentState.CONFIRMED,
} satisfies Prisma.PaymentWhereInput;

/**
 * A Plan still standing: what brings the Gift Class and the founder's place,
 * and what a friend buys for her host to win a class. A single class is no
 * Plan, and neither is an Evaluation, whose Payment carries the class count of
 * the Plan it was paid under (owner, 2026-12-24).
 */
export const standingPlanWhere = {
  ...standingSaleWhere,
  classAllowanceSnapshot: { gt: singleClassAllowance },
} satisfies Prisma.PaymentWhereInput;

/** A single class counts: `hasEarlierPlanPayment` decides the Gift Class. */
export const hasEarlierRealPayment = async (
  transaction: Transaction,
  input: { clientId: string },
): Promise<boolean> => {
  const earlier = await transaction.payment.findFirst({
    where: {
      clientId: input.clientId,
      ...standingSaleWhere,
    },
    select: { id: true },
  });
  return earlier !== null;
};
