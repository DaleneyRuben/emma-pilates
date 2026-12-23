import { retrySerializable } from '../../database/retry-serializable';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { sweepEach } from '../../jobs/sweep-each';
import { boliviaDate } from '../../time/bolivia-time';
import { moveReturnedClasses } from './move-returned-classes';

type LeftBehind = {
  id: string;
  clientId: string;
  renewalId: string;
  renewalStartsOn: Date;
  paymentId: string;
  /** Who made the cut: a class that moves needs an author. */
  authorAccountId: string;
};

// A Plan that a sale still standing cut short, now over, which holds classes.
// A voided sale gave the days back, so its cut no longer counts; a courtesy
// ends with whatever it holds (booking ADR-0005).
const findLeftBehind = (
  prisma: Prisma.TransactionClient,
  now: Date,
  subscriptionId: string | null = null,
): Promise<LeftBehind[]> => {
  const today = boliviaDate(now).toISOString().slice(0, 10);
  return prisma.$queryRaw<LeftBehind[]>`
    SELECT DISTINCT ON (old.id)
           old.id, old.client_id AS "clientId",
           renewal.id AS "renewalId", renewal.starts_on AS "renewalStartsOn",
           renewal.payment_id AS "paymentId",
           cut.actor_account_id AS "authorAccountId"
      FROM system.audit_records cut
      JOIN booking.subscriptions old ON old.id = cut.target_id
      JOIN booking.payments sold ON sold.id = old.payment_id
      JOIN booking.subscriptions renewal
        ON renewal.payment_id = cut.correlation_id
     WHERE cut.action_code = 'subscription.ended_early'
       AND cut.target_type = 'subscription'
       AND cut.actor_account_id IS NOT NULL
       AND (${subscriptionId}::uuid IS NULL OR old.id = ${subscriptionId}::uuid)
       AND NOT old.ended_by_void
       AND (old.state = 'expired' OR old.ends_on < ${today}::date)
       AND sold.method <> 'courtesy'
       AND NOT renewal.ended_by_void
       AND renewal.state = 'active' AND renewal.ends_on >= ${today}::date
       AND (old.remaining_class_allowance > 0
         OR (SELECT sum(adjustment.classes)
               FROM booking.allowance_adjustments adjustment
              WHERE adjustment.subscription_id = old.id
                AND adjustment.deleted_at IS NULL) > 0)
     ORDER BY old.id, cut.occurred_at DESC, cut.id`;
};

/**
 * A class that came back to a Plan after its renewal was confirmed serves her
 * until that Plan ends. What is left then passes to the renewal that cut it
 * short (booking ADR-0023), however it came back.
 */
export const createLeftBehindClassesJob = (
  prisma: PrismaClient,
  now: () => Date,
) => ({
  execute: async (): Promise<{ moved: number }> => {
    const instant = now();
    let moved = 0;
    await sweepEach(
      'left_behind_classes',
      await findLeftBehind(prisma, instant),
      (plan) => plan.id,
      async ({ id }) => {
        moved += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              const [plan] = await findLeftBehind(transaction, instant, id);
              if (plan === undefined) return 0;
              await moveReturnedClasses(
                transaction,
                {
                  clientId: plan.clientId,
                  paymentId: plan.paymentId,
                  actor: {
                    accountId: plan.authorAccountId,
                    role: null,
                    impersonationId: null,
                  },
                  byWorker: true,
                  now: instant,
                },
                {
                  from: plan.id,
                  to: plan.renewalId,
                  startsOn: plan.renewalStartsOn,
                },
              );
              return 1;
            },
            { isolationLevel: 'Serializable' },
          ),
        );
      },
    );
    return { moved };
  },
});
