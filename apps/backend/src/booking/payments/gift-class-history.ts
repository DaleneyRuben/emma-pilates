import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import { singleClassAllowance } from './founder-membership';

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

/** A single class counts: this is not what decides the Gift Class. */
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

/**
 * What uses up the Gift Class: another Plan of hers still standing. No single
 * class, and no Evaluation, whose Payment carries her Plan's class count.
 */
export const hasEarlierPlan = async (
  transaction: Transaction,
  input: { clientId: string; paymentId: string },
): Promise<boolean> => {
  const earlier = await transaction.payment.findFirst({
    where: {
      clientId: input.clientId,
      id: { not: input.paymentId },
      ...standingPlanWhere,
      classAllowanceSnapshot: { gt: singleClassAllowance },
    },
    select: { id: true },
  });
  return earlier !== null;
};
