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

/** `standingPlanWhere`, for a sale that may have been voided since. */
const planSale = (sale: 'voided' | 'held') =>
  Prisma.raw(`${sale}.kind = 'plan' AND ${sale}.state IN ('confirmed', 'voided')
      AND ${sale}.method <> 'courtesy' AND ${sale}.plan_price_centavos > 0
      AND ${sale}.class_allowance_snapshot > 1`);

/**
 * The friend has had a Plan all along since a void gave the class back, so it
 * is owed to the same host: `readReturnedTo`, in SQL. She was without one if
 * no sale covers that moment, or the moment one of her sales was voided.
 */
const hadPlanSince = Prisma.sql`NOT EXISTS (
  SELECT 1
  FROM (
    SELECT reward.deleted_at AS moment
    UNION ALL
    SELECT voided.voided_at FROM booking.payments voided
    WHERE voided.client_id = sale.client_id
      AND voided.voided_at > reward.deleted_at
      AND ${planSale('voided')}
  ) ending
  WHERE NOT EXISTS (
    SELECT 1 FROM booking.payments held
    WHERE held.client_id = sale.client_id
      AND held.decided_at <= ending.moment
      AND (held.voided_at IS NULL OR held.voided_at > ending.moment)
      AND ${planSale('held')}
  )
)`;

/**
 * Whoever the desk brought to a host: with the code she has now or, once she
 * has her free class, with the host who gave it; and with a host who won a
 * class with her purchase, whatever the desk did since with her code.
 */
const broughtByTheDesk = Prisma.sql`(
  SELECT a.id, 1 AS rank, a.client_id AS friend_id,
         COALESCE(pass.host_client_id, a.referrer_client_id) AS host_id
  FROM booking.client_acquisitions a
  LEFT JOIN booking.guest_passes pass
    ON pass.friend_client_id = a.client_id AND pass.deleted_at IS NULL
  WHERE a.deleted_at IS NULL
  UNION ALL
  SELECT reward.id, 2, sale.client_id, reward.client_id
  FROM booking.allowance_adjustments reward
  JOIN booking.subscriptions host_plan ON host_plan.id = reward.subscription_id
  JOIN system.audit_records record
    ON record.target_type = 'allowance_adjustment'
   AND record.target_id = reward.id
   AND record.action_code = 'allowance_adjustment.recorded'
  JOIN booking.payments sale ON sale.id = record.correlation_id
  WHERE reward.reason = 'invite_converted'
    AND (reward.deleted_at IS NULL OR (
      host_plan.ended_by_void AND ${hadPlanSince}
    ))
    AND sale.client_id <> reward.client_id
)`;

/** Who closed her account stays; a registration never confirmed does not. */
const registered = Prisma.sql`(
  friend.deleted_at IS NULL OR account.activated_at IS NOT NULL
)`;

/**
 * Who invited whom, as the host and the desk read it. A registration in the
 * app writes a Referral, which never changes (PAY-001). A friend the desk
 * brought has none with that host, so she is read from what stands and dated
 * the day she was registered (R22, 2026-12-24). One removed before she
 * activated her account is in no list, however she was brought. It is raw SQL, so it keeps the store-review
 * wall itself (AFT-039).
 */
export const listedReferrals = () => Prisma.sql`(
  SELECT r.id, r.referrer_client_id, r.referred_client_id, r.state::text,
         r.created_at, r.awarded_at, r.award_centavos
  FROM booking.referrals r
  JOIN booking.clients friend ON friend.id = r.referred_client_id
  LEFT JOIN system.accounts account ON account.client_id = friend.id
  WHERE ${bothInScope('r.referrer_client_id', 'r.referred_client_id')}
    AND ${registered}
  UNION ALL
  (SELECT DISTINCT ON (desk.friend_id, desk.host_id)
          desk.id, desk.host_id, desk.friend_id, 'pending',
          friend.created_at, NULL, NULL
   FROM ${broughtByTheDesk} desk
   JOIN booking.clients friend ON friend.id = desk.friend_id
   LEFT JOIN system.accounts account ON account.client_id = desk.friend_id
   WHERE desk.host_id IS NOT NULL
     AND ${bothInScope('desk.host_id', 'desk.friend_id')}
     AND ${registered}
     AND NOT EXISTS (
       SELECT 1 FROM booking.referrals r
       WHERE r.referred_client_id = desk.friend_id
         AND r.referrer_client_id = desk.host_id
     )
   ORDER BY desk.friend_id, desk.host_id, desk.rank, desk.id)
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

export const countReferralsOfHost = async (
  prisma: Pick<PrismaClient, '$queryRaw'>,
  hostClientId: string,
): Promise<number> => {
  const [{ total }] = await prisma.$queryRaw<[{ total: number }]>`
    SELECT count(*)::int AS total
    FROM ${listedReferrals()} r
    WHERE r.referrer_client_id = ${hostClientId}::uuid`;
  return total;
};
