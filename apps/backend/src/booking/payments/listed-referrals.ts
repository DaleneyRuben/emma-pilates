import { scopedClientWhere } from '../../database/store-review-sql-fragments';
import {
  Prisma,
  type PrismaClient,
  type ReferralState,
} from '../../generated/prisma/client';

export type ListedReferral = {
  id: string;
  referrerClientId: string;
  referredClientId: string;
  state: Lowercase<ReferralState>;
  createdAt: Date;
  awardedAt: Date | null;
  awardCentavos: number | null;
};

const bothInScope = (host: string, friend: string) =>
  Prisma.sql`${scopedClientWhere(host)} AND ${scopedClientWhere(friend)}`;

/**
 * Who invited whom, as the host and the desk read it. A registration in the
 * app writes a Referral, which never changes (PAY-001). A friend the desk
 * invited, or whose code it added or corrected, has none with that host, so
 * she is read from the code she has now and dated the day she was registered
 * (R22, 2026-12-24). One who has a free class is with the host who gave it,
 * and an invitation removed before she activated it is in none.
 * It is raw SQL, so it keeps the store-review wall itself (AFT-039).
 */
export const listedReferrals = () => Prisma.sql`(
  SELECT r.id, r.referrer_client_id, r.referred_client_id, r.state::text,
         r.created_at, r.awarded_at, r.award_centavos
  FROM booking.referrals r
  WHERE ${bothInScope('r.referrer_client_id', 'r.referred_client_id')}
  UNION ALL
  SELECT a.id, held.host_id, a.client_id, 'pending', friend.created_at, NULL, NULL
  FROM booking.client_acquisitions a
  JOIN booking.clients friend ON friend.id = a.client_id
  LEFT JOIN system.accounts account ON account.client_id = a.client_id
  LEFT JOIN booking.guest_passes pass
    ON pass.friend_client_id = a.client_id AND pass.deleted_at IS NULL
  CROSS JOIN LATERAL (
    SELECT COALESCE(pass.host_client_id, a.referrer_client_id) AS host_id
  ) held
  WHERE a.deleted_at IS NULL
    AND held.host_id IS NOT NULL
    AND ${bothInScope('held.host_id', 'a.client_id')}
    AND (friend.deleted_at IS NULL OR account.activated_at IS NOT NULL)
    AND NOT EXISTS (
      SELECT 1 FROM booking.referrals r
      WHERE r.referred_client_id = a.client_id
        AND r.referrer_client_id = held.host_id
    )
)`;

/** What to select from `listedReferrals`, under the alias `r`. */
export const listedReferralColumns = Prisma.sql`
  r.id, r.referrer_client_id AS "referrerClientId",
  r.referred_client_id AS "referredClientId", r.state,
  r.created_at AS "createdAt", r.awarded_at AS "awardedAt",
  r.award_centavos AS "awardCentavos"`;

export const readReferralsOfHost = (
  prisma: Pick<PrismaClient, '$queryRaw'>,
  hostClientId: string,
): Promise<ListedReferral[]> =>
  prisma.$queryRaw<ListedReferral[]>`
    SELECT ${listedReferralColumns}
    FROM ${listedReferrals()} r
    WHERE r.referrer_client_id = ${hostClientId}::uuid
    ORDER BY r.created_at DESC, r.id DESC`;
