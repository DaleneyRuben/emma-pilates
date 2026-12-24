import { Prisma } from '../../generated/prisma/client';
import { singleClassAllowance } from './founder-membership';
import { standingPlanWhere } from './gift-class-history';

type Transaction = Prisma.TransactionClient;

/**
 * Another Plan of hers still standing, which uses up both the founder's place
 * of a first Plan and the Gift Class. A single class is no Plan, and neither
 * is an Evaluation, whose Payment carries the class count of the Plan it was
 * paid under (owner, 2026-12-24).
 */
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
      ...standingPlanWhere,
      classAllowanceSnapshot: { gt: singleClassAllowance },
    },
    select: { id: true },
  });
  return earlier !== null;
};

// Its SQL twin, for booking.payments under `alias`.
export const earlierPlanPaymentSql = (alias: string): Prisma.Sql =>
  Prisma.raw(`${alias}.kind = 'plan'
    AND ${alias}.state = 'confirmed'
    AND ${alias}.method <> 'courtesy'
    AND ${alias}.plan_price_centavos > 0
    AND ${alias}.class_allowance_snapshot > ${singleClassAllowance}`);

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
