import type {
  FounderMembershipStatus,
  Prisma,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { earlierPlanPaymentSql } from './founder-plan-history';
import { deskHoldMilliseconds } from './founder-reservation';
import type { HeldFounder } from './prisma-founder-membership';
import { PaymentRuleError } from './payment-errors';
import type { ActiveSubscriptionFacts } from './purchase-eligibility';
import { loadSubscriptionFacts } from './subscription-allocation';

type Transaction = Prisma.TransactionClient;

/** What already stands between a Client and a new sale. */
export type Buyer = {
  /** Her invitation was cancelled, or her account closed: nobody sells to her. */
  removed: boolean;
  /** The Subscription in force, or the last one if none was renewed. */
  activeSubscriptionId: string | null;
  futureSubscriptionId: string | null;
  openPurchaseIntentId: string | null;
  pendingPaymentId: string | null;
  heldFounder: HeldFounder | null;
  /**
   * Until when she keeps the place of a purchase she closed to choose another
   * Plan: the deadline of the first one.
   */
  keptPlaceUntil: Date | null;
  /** A real Plan already paid: too late for a first founder place. */
  earlierPlanPayment: boolean;
};

type BuyerRow = Omit<Buyer, 'heldFounder'> & {
  heldId: string | null;
  heldStatus: FounderMembershipStatus;
  heldNumber: number;
  heldSince: Date;
};

const unknown: Buyer = {
  removed: true,
  activeSubscriptionId: null,
  futureSubscriptionId: null,
  openPurchaseIntentId: null,
  pendingPaymentId: null,
  heldFounder: null,
  keptPlaceUntil: null,
  earlierPlanPayment: false,
};

// Locks the Client's row before any money moves and reads, in the same round
// trip, everything that decides whether she may buy. A first purchase learns
// here that she has no Plan, and asks nothing else about it. The places held
// for too long, by a QR at the desk or by a purchase past its deadline, are
// freed on the way: `released` runs whole although nothing reads it but the
// join, which still sees them as they were.
export const lockBuyer = async (
  transaction: Transaction,
  input: { clientId: string; now: Date; ignorePurchaseIntentId?: string },
): Promise<Buyer> => {
  const today = boliviaDate(input.now).toISOString().slice(0, 10);
  const lapsed = new Date(input.now.getTime() - deskHoldMilliseconds);
  const [row] = await transaction.$queryRaw<BuyerRow[]>`
    WITH released AS (
      UPDATE booking.founder_memberships
         SET deleted_at = ${input.now}, updated_at = ${input.now}
       WHERE status = 'reserved' AND deleted_at IS NULL
         AND payment_id IS NULL
         AND ((purchase_intent_id IS NULL AND since <= ${lapsed})
           OR purchase_intent_id IN (
             SELECT id FROM booking.purchase_intents
              WHERE state <> 'submitted' AND expires_at <= ${input.now}))
      RETURNING id)
    SELECT client.deleted_at IS NOT NULL AS removed,
           (SELECT id FROM booking.subscriptions
             WHERE client_id = client.id AND state = 'active'
               AND NOT ended_by_void AND starts_on <= ${today}::date
             ORDER BY ends_on DESC, id DESC LIMIT 1)
             AS "activeSubscriptionId",
           (SELECT id FROM booking.subscriptions
             WHERE client_id = client.id AND state = 'active'
               AND NOT ended_by_void AND starts_on > ${today}::date
             LIMIT 1)
             AS "futureSubscriptionId",
           (SELECT id FROM booking.purchase_intents
             WHERE client_id = client.id AND state = 'open'
               AND expires_at > ${input.now}
               AND id IS DISTINCT FROM ${input.ignorePurchaseIntentId ?? null}::uuid
             LIMIT 1)
             AS "openPurchaseIntentId",
           (SELECT id FROM booking.payments
             WHERE client_id = client.id AND state = 'pending'
               AND kind = 'plan'
             LIMIT 1)
             AS "pendingPaymentId",
           EXISTS (SELECT 1 FROM booking.payments paid
                    WHERE paid.client_id = client.id
                      AND ${earlierPlanPaymentSql('paid')})
             AS "earlierPlanPayment",
           held.id AS "heldId", upper(held.status::text) AS "heldStatus",
           held.number AS "heldNumber", held.since AS "heldSince",
           (SELECT expires_at FROM booking.purchase_intents
             WHERE id = held.purchase_intent_id AND state = 'expired')
             AS "keptPlaceUntil"
      FROM booking.clients client
      LEFT JOIN booking.founder_memberships held
        ON held.client_id = client.id AND held.deleted_at IS NULL
       AND held.id NOT IN (SELECT id FROM released)
     WHERE client.id = ${input.clientId}::uuid
       FOR UPDATE OF client`;
  if (row === undefined) return unknown;
  const { heldId, heldStatus, heldNumber, heldSince, ...buyer } = row;
  return {
    ...buyer,
    heldFounder:
      heldId === null
        ? null
        : {
            id: heldId,
            status: heldStatus,
            number: heldNumber,
            since: heldSince,
          },
  };
};

export const requireLiveBuyer = ({ removed }: Buyer): void => {
  if (removed) {
    throw new PaymentRuleError('client_not_found', 'Client not found');
  }
};

export const activeSubscriptionOf = (
  transaction: Transaction,
  buyer: Buyer,
  now: Date,
): Promise<ActiveSubscriptionFacts | null> =>
  buyer.activeSubscriptionId === null
    ? Promise.resolve(null)
    : loadSubscriptionFacts(transaction, buyer.activeSubscriptionId, now);
