import type {
  FounderMembershipStatus,
  Prisma,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { earlierPlanPaymentSql } from './founder-plan-history';
import type { HeldFounder } from './prisma-founder-membership';
import type { ActiveSubscriptionFacts } from './purchase-eligibility';
import { loadSubscriptionFacts } from './subscription-allocation';

type Transaction = Prisma.TransactionClient;

/** What already stands between a Client and a new sale. */
export type Buyer = {
  /** The Subscription in force, or the last one if none was renewed. */
  activeSubscriptionId: string | null;
  futureSubscriptionId: string | null;
  openPurchaseIntentId: string | null;
  pendingPaymentId: string | null;
  heldFounder: HeldFounder | null;
  /** A real Plan already paid: too late for a first founder place. */
  earlierPlanPayment: boolean;
};

type BuyerRow = Omit<Buyer, 'heldFounder'> & {
  heldId: string | null;
  heldStatus: FounderMembershipStatus;
  heldNumber: number;
  heldSince: Date;
};

const newcomer: Buyer = {
  activeSubscriptionId: null,
  futureSubscriptionId: null,
  openPurchaseIntentId: null,
  pendingPaymentId: null,
  heldFounder: null,
  earlierPlanPayment: false,
};

// Locks the Client's row before any money moves and reads, in the same round
// trip, everything that decides whether she may buy. A first purchase learns
// here that she has no Plan, and asks nothing else about it.
export const lockBuyer = async (
  transaction: Transaction,
  input: { clientId: string; now: Date; ignorePurchaseIntentId?: string },
): Promise<Buyer> => {
  const today = boliviaDate(input.now).toISOString().slice(0, 10);
  const [row] = await transaction.$queryRaw<BuyerRow[]>`
    SELECT (SELECT id FROM booking.subscriptions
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
           held.number AS "heldNumber", held.since AS "heldSince"
      FROM booking.clients client
      LEFT JOIN booking.founder_memberships held
        ON held.client_id = client.id AND held.deleted_at IS NULL
     WHERE client.id = ${input.clientId}::uuid
       FOR UPDATE OF client`;
  if (row === undefined) return newcomer;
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

export const activeSubscriptionOf = (
  transaction: Transaction,
  buyer: Buyer,
  now: Date,
): Promise<ActiveSubscriptionFacts | null> =>
  buyer.activeSubscriptionId === null
    ? Promise.resolve(null)
    : loadSubscriptionFacts(transaction, buyer.activeSubscriptionId, now);
