import { scopedClientWhere } from '../../database/store-review-sql-fragments';
import type { Prisma } from '../../generated/prisma/client';
import { readClosedDays } from '../studio-closures/read-closed-days';
import type { FounderRules } from './founder-membership';
import type { StartDateRules } from './prisma-start-date-allocation';

export type SaleRules = StartDateRules &
  FounderRules & {
    /** The founder places held now, active or reserved. */
    founderPlacesTaken: number;
    /** The last founder number given, even if its place is free again. */
    lastFounderNumber: number;
  };

// The current Studio Settings and the founder places left, read once per
// sale. Each side of the store-review wall fills its own places, but a number
// is unique across both: one a store reviewer took is never given again.
export const readSaleRules = async (
  transaction: Prisma.TransactionClient,
): Promise<SaleRules> => {
  const [rules] = await transaction.$queryRaw<SaleRules[]>`
    SELECT settings.start_date_limit_days AS "startDateLimitDays",
           settings.opening_date AS "openingDate",
           settings.founder_places AS "founderPlaces",
           settings.founder_discount_percent AS "founderDiscountPercent",
           settings.founder_gap_days AS "founderGapDays",
           (SELECT count(*)::int FROM booking.founder_memberships place
             WHERE place.deleted_at IS NULL
               AND place.status IN ('active', 'reserved')
               AND ${scopedClientWhere('place.client_id')})
             AS "founderPlacesTaken",
           (SELECT coalesce(max(number), 0)::int
              FROM booking.founder_memberships)
             AS "lastFounderNumber"
      FROM booking.studio_settings_versions settings
     ORDER BY settings.version DESC
     LIMIT 1`;
  if (rules === undefined) throw new Error('Studio Settings have no version');
  return { ...rules, closedDays: await readClosedDays(transaction) };
};
