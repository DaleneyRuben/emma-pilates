import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import {
  listedReferralColumns,
  listedReferrals,
  type ListedReferral,
} from '../payments/listed-referrals';
import { containsPattern } from '../search-pattern';

/** One page of who invited whom, with the counts that AW26 shows. */
export const readReferralPage = async (
  prisma: PrismaClient,
  query: { page: number; pageSize: number; query?: string },
) => {
  const search = query.query?.trim() ? query.query : null;
  const matching =
    search === null
      ? Prisma.empty
      : Prisma.sql`
          JOIN booking.clients referrer ON referrer.id = r.referrer_client_id
          JOIN booking.clients referred ON referred.id = r.referred_client_id
          WHERE booking.search_text(referrer.name) LIKE booking.search_text(${containsPattern(search)})
             OR booking.search_text(referred.name) LIKE booking.search_text(${containsPattern(search)})`;
  const [rows, [matches], byState] = await Promise.all([
    prisma.$queryRaw<ListedReferral[]>`
      SELECT ${listedReferralColumns} FROM ${listedReferrals()} r ${matching}
      ORDER BY r.created_at DESC, r.id ASC
      LIMIT ${query.pageSize} OFFSET ${(query.page - 1) * query.pageSize}`,
    prisma.$queryRaw<[{ total: number }]>`
      SELECT count(*)::int AS total FROM ${listedReferrals()} r ${matching}`,
    // AW26's subtitle counts the whole studio, whatever the search.
    prisma.$queryRaw<{ state: ListedReferral['state']; total: number }[]>`
      SELECT r.state, count(*)::int AS total FROM ${listedReferrals()} r
      GROUP BY r.state`,
  ]);
  // "N referidas en total": every friend of the referrer, not only the ones
  // the search kept.
  const byReferrer =
    rows.length === 0
      ? []
      : await prisma.$queryRaw<{ referrerClientId: string; total: number }[]>`
          SELECT r.referrer_client_id AS "referrerClientId",
                 count(*)::int AS total
          FROM ${listedReferrals()} r
          WHERE r.referrer_client_id = ANY(${rows.map(
            ({ referrerClientId }) => referrerClientId,
          )}::uuid[])
          GROUP BY r.referrer_client_id`;
  const names = new Map(
    (
      await prisma.client.findMany({
        where: {
          id: {
            in: rows.flatMap(({ referrerClientId, referredClientId }) => [
              referrerClientId,
              referredClientId,
            ]),
          },
        },
        select: { id: true, name: true },
      })
    ).map(({ id, name }) => [id, name]),
  );
  const stateCount = (state: ListedReferral['state']) =>
    byState.find((group) => group.state === state)?.total ?? 0;
  return {
    rows: rows.map((row) => ({
      ...row,
      referrerName: names.get(row.referrerClientId) ?? '',
      referredName: names.get(row.referredClientId) ?? '',
      referrerReferralCount:
        byReferrer.find(
          ({ referrerClientId }) => referrerClientId === row.referrerClientId,
        )?.total ?? 0,
    })),
    totalItems: matches.total,
    awardedCount: stateCount('awarded'),
    pendingCount: stateCount('pending'),
  };
};
