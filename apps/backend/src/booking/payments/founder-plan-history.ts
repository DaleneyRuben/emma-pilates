import {
  PaymentMethod,
  PaymentState,
  Prisma,
} from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

// A single class is not a Plan, so it leaves the first real Plan eligible.
// The Gift Class keeps its own history: a single class still counts there.
export const hasEarlierPlanPayment = async (
  transaction: Transaction,
  input: { clientId: string; paymentId?: string },
): Promise<boolean> => {
  const earlier = await transaction.payment.findFirst({
    where: {
      clientId: input.clientId,
      ...(input.paymentId === undefined
        ? {}
        : { id: { not: input.paymentId } }),
      state: PaymentState.CONFIRMED,
      method: { not: PaymentMethod.COURTESY },
      planPriceCentavos: { gt: 0 },
      classAllowanceSnapshot: { gt: 1 },
    },
    select: { id: true },
  });
  return earlier !== null;
};

// Its SQL twin, for booking.payments under `alias`.
export const earlierPlanPaymentSql = (alias: string): Prisma.Sql =>
  Prisma.raw(`${alias}.state = 'confirmed'
    AND ${alias}.method <> 'courtesy'
    AND ${alias}.plan_price_centavos > 0
    AND ${alias}.class_allowance_snapshot > 1`);

/** What the founder gap reads of a Subscription's Payment. */
export const founderGapPaymentSelect = {
  classAllowanceSnapshot: true,
  createdAt: true,
} as const;

/**
 * A single class bought before she became a founder is no Plan of hers to
 * leave a gap after (owner 2026-12-22). One bought since then counts, so a
 * founder may fill the days between two Plans with it.
 */
export const countsInFounderGap = (
  payment: { classAllowanceSnapshot: number; createdAt: Date } | null,
  since: Date,
): boolean =>
  payment === null ||
  payment.classAllowanceSnapshot > 1 ||
  payment.createdAt.getTime() >= since.getTime();
