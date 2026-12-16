import type { Prisma } from '../../generated/prisma/client';
import { realClientSql } from '../../database/store-review-sql';

// REL-016 marks store-review Accounts. Their sales never count toward income,
// first-plan rules, renewals, or pay (AFT-039: the same wall that hides them
// from the real studio, stated here so it holds in every scope).
export const storeReviewExclusion: Prisma.PaymentWhereInput = {
  client: { NOT: { account: { is: { storeReview: true } } } },
};

// Its SQL twin, a condition on the sale's Client.
const storeReviewExclusionSql = (alias: string): string =>
  realClientSql(`${alias}.client_id`);

// A real Plan sale: a cash or transfer sale of more than one class at a
// price. A Guest Pass, Courtesy Access, and a single class are not one.
export const realPlanSaleWhere: Prisma.PaymentWhereInput = {
  kind: 'PLAN',
  method: { in: ['TRANSFER', 'CASH'] },
  planPriceCentavos: { gt: 0 },
  classAllowanceSnapshot: { gt: 1 },
  ...storeReviewExclusion,
};

// The same rule for raw SQL over booking.payments under `alias`.
export const realPlanSaleSql = (alias: string): string =>
  `${alias}.kind = 'plan'
   AND ${alias}.method IN ('cash', 'transfer')
   AND ${alias}.plan_price_centavos > 0
   AND ${alias}.class_allowance_snapshot > 1
   AND ${storeReviewExclusionSql(alias)}`;
