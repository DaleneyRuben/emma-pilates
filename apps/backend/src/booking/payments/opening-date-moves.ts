import { Prisma } from '../../generated/prisma/client';

/**
 * Booking ADR-0018: a sale nobody confirmed yet starts no earlier than an
 * Opening Date set after it was sold. The sale itself cannot be edited, and
 * the versions of the Studio Settings already say when each day was set, so
 * nothing else is stored. `soldAt` is an SQL expression.
 */
const openingSetSince = (soldAt: Prisma.Sql): Prisma.Sql => Prisma.sql`(
  SELECT max(set.opening_date)
    FROM booking.studio_settings_versions AS set
    LEFT JOIN booking.studio_settings_versions AS before
      ON before.version = set.version - 1
   WHERE set.created_at >= ${soldAt}
     AND set.opening_date IS DISTINCT FROM before.opening_date
     AND set.opening_date > (set.created_at AT TIME ZONE 'America/La_Paz')::date)`;

export const readOpeningSetSince = async (
  transaction: Prisma.TransactionClient,
  sale: { paymentId: string } | { purchaseIntentId: string },
): Promise<Date | null> => {
  const soldAt =
    'paymentId' in sale
      ? Prisma.sql`(SELECT created_at FROM booking.payments
                     WHERE id = ${sale.paymentId}::uuid)`
      : Prisma.sql`(SELECT created_at FROM booking.purchase_intents
                     WHERE id = ${sale.purchaseIntentId}::uuid)`;
  const [row] = await transaction.$queryRaw<{ opening: Date | null }[]>`
    SELECT ${openingSetSince(soldAt)} AS opening`;
  return row.opening;
};

export const latestDay = (day: Date, other: Date | null): Date =>
  other !== null && other > day ? other : day;

export type StartMove = {
  target: 'subscription' | 'payment' | 'purchase_intent';
  id: string;
  clientId: string;
  previousStartsOn: Date;
  startsOn: Date;
};

/**
 * Transfers in review and purchases still open that the new Opening Date
 * moves. Read before its version is written: afterwards they already say it.
 */
export const readUnconfirmedMoves = async (
  transaction: Pick<Prisma.TransactionClient, '$queryRaw'>,
  openingDate: Date,
): Promise<StartMove[]> => {
  const rows = await transaction.$queryRaw<
    Pick<StartMove, 'target' | 'id' | 'clientId' | 'previousStartsOn'>[]
  >`
    SELECT target, id, client_id AS "clientId",
           starts_on AS "previousStartsOn"
      FROM (
        SELECT sale.target, sale.id, sale.client_id,
               greatest(
                 sale.starts_on
                   + coalesce((SELECT sum(days) FROM booking.freeze_moves
                                WHERE payment_id = sale.payment_id
                                   OR purchase_intent_id = sale.intent_id), 0)::int
                   + coalesce((SELECT sum(days) FROM booking.health_pause_sale_moves
                                WHERE payment_id = sale.payment_id
                                   OR purchase_intent_id = sale.intent_id), 0)::int,
                 ${openingSetSince(Prisma.sql`sale.sold_at`)}
               ) AS starts_on
          FROM (
            SELECT 'payment' AS target, p.id, p.client_id, p.starts_on,
                   CASE WHEN p.purchase_intent_id IS NULL THEN p.id END AS payment_id,
                   p.purchase_intent_id AS intent_id,
                   coalesce(i.created_at, p.created_at) AS sold_at
              FROM booking.payments AS p
              LEFT JOIN booking.purchase_intents AS i ON i.id = p.purchase_intent_id
             WHERE p.state = 'pending' AND p.kind = 'plan'
            UNION ALL
            SELECT 'purchase_intent', i.id, i.client_id, i.starts_on,
                   NULL, i.id, i.created_at
              FROM booking.purchase_intents AS i
             WHERE i.state = 'open'
          ) AS sale
      ) AS unconfirmed
     WHERE starts_on < ${openingDate}::date
     ORDER BY target, id`;
  return rows.map((row) => ({ ...row, startsOn: openingDate }));
};

type SoldBefore = { openingDate: Date; notStartedAfter: Date };

// The next Plan follows by as many days as the two would overlap.
const soldPlansMoved = (input: SoldBefore): Prisma.Sql => Prisma.sql`
    WITH sold AS (
      SELECT s.id, s.client_id, s.starts_on, s.ends_on,
             ${input.openingDate}::date - s.starts_on AS days
        FROM booking.subscriptions AS s
        JOIN booking.payments AS p ON p.id = s.payment_id
       WHERE s.state = 'active' AND NOT s.ended_by_void
         AND p.state = 'confirmed' AND p.method <> 'courtesy'
         AND s.starts_on > ${input.notStartedAfter}::date
         AND s.starts_on < ${input.openingDate}::date
    ), moved AS (
      SELECT id, starts_on, days FROM sold
      UNION ALL
      SELECT next.id, next.starts_on,
             max(sold.ends_on + sold.days + 1 - next.starts_on)
        FROM sold
        JOIN booking.subscriptions AS next
          ON next.client_id = sold.client_id
         AND next.starts_on > sold.ends_on
         AND next.starts_on <= sold.ends_on + sold.days
         AND next.state = 'active' AND NOT next.ended_by_void
       WHERE next.id NOT IN (SELECT id FROM sold)
       GROUP BY next.id, next.starts_on
    )`;

/** How many Plans would start on the new Opening Date itself. */
export const countSoldPlansMoved = async (
  client: Pick<Prisma.TransactionClient, '$queryRaw'>,
  input: SoldBefore,
): Promise<number> => {
  const [row] = await client.$queryRaw<{ plans: number }[]>`
    ${soldPlansMoved(input)}
    SELECT count(*)::int AS plans FROM sold`;
  return row.plans;
};

/**
 * Plans already sold that would start before the new Opening Date start that
 * day and keep their length. One running already stays, and so does a free
 * access, which is no sale. What the Client has after it makes room.
 */
export const moveSoldPlans = async (
  transaction: Prisma.TransactionClient,
  input: SoldBefore & { now: Date },
): Promise<StartMove[]> => {
  const rows = await transaction.$queryRaw<
    Pick<StartMove, 'id' | 'clientId' | 'previousStartsOn' | 'startsOn'>[]
  >`
    ${soldPlansMoved(input)}
    UPDATE booking.subscriptions AS s
       SET starts_on = s.starts_on + moved.days,
           ends_on = s.ends_on + moved.days,
           updated_at = ${input.now}
      FROM moved
     WHERE s.id = moved.id
    RETURNING s.id, s.client_id AS "clientId",
              moved.starts_on AS "previousStartsOn",
              s.starts_on AS "startsOn"`;
  return rows.map((row) => ({ target: 'subscription', ...row }));
};
