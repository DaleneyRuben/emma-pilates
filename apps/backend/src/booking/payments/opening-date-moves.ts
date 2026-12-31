import { Prisma } from '../../generated/prisma/client';
import { PaymentMethod, SubscriptionState } from '../../generated/prisma/enums';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import type { CivilRange } from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { moveSoldPlansWithDaysOff } from './opening-date-moves-with-days-off';
import { readPausesOfPlansAhead } from './opening-date-pauses';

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

// The code in full, as the audit event catalog lists it.
const moveAudit = { actionCode: 'studio_settings.sale_start_moved' };

/** The audit of each start a new Opening Date moved. */
export const saleStartMoved = moveAudit.actionCode;

type Sale = { paymentId: string } | { purchaseIntentId: string };

const readOpeningSetSince = async (
  transaction: Prisma.TransactionClient,
  sale: Sale,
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

// A sale whose Client has a Plan moved onto that day starts after it.
const followMovedPlan = async (
  transaction: Prisma.TransactionClient,
  sale: Sale,
  opening: Date,
  start: Date,
  dates?: ReadonlyMap<string, CivilRange>,
): Promise<Date> => {
  const plans = await transaction.subscription.findMany({
    where: {
      client:
        'paymentId' in sale
          ? { payments: { some: { id: sale.paymentId } } }
          : { purchaseIntents: { some: { id: sale.purchaseIntentId } } },
      state: SubscriptionState.ACTIVE,
      endedByVoid: false,
      payment: {
        method: { not: PaymentMethod.COURTESY },
        // Its own Plan, once confirmed, is not one to follow. A cash sale has
        // no Purchase Intent, and in SQL null differs from nothing.
        ...('paymentId' in sale
          ? { id: { not: sale.paymentId } }
          : {
              OR: [
                { purchaseIntentId: null },
                { purchaseIntentId: { not: sale.purchaseIntentId } },
              ],
            }),
      },
    },
    select: { id: true, startsOn: true, endsOn: true },
  });
  return plans
    .map((plan) => dates?.get(plan.id) ?? plan)
    .filter(
      ({ startsOn, endsOn }) =>
        startsOn >= opening && startsOn <= start && endsOn >= start,
    )
    .reduce((day, { endsOn }) => latest(day, addCivilDays(endsOn, 1)), start);
};

const latest = (day: Date, other: Date | null): Date =>
  other !== null && other > day ? other : day;

/**
 * The day a sale nobody confirmed yet starts, given the day it would start
 * without a new Opening Date: that date at the earliest, and after the Plan
 * the same change moved onto it. `dates` are the Plans' own, when not as
 * stored: while a pause is being changed or taken off.
 */
export const startAfterOpening = async (
  transaction: Prisma.TransactionClient,
  sale: Sale,
  day: Date,
  dates?: ReadonlyMap<string, CivilRange>,
): Promise<Date> => {
  const opening = await readOpeningSetSince(transaction, sale);
  return opening === null
    ? day
    : followMovedPlan(transaction, sale, opening, latest(day, opening), dates);
};

export type StartMove = {
  target: 'subscription' | 'payment' | 'purchase_intent';
  id: string;
  clientId: string;
  previousStartsOn: Date;
  startsOn: Date;
};

type UnconfirmedSale = Pick<StartMove, 'target' | 'id' | 'clientId'> & {
  paymentId: string | null;
  intentId: string | null;
  startsOn: Date;
  opening: Date | null;
  hasPlanAhead: boolean;
};

/**
 * Transfers in review and purchases still open that a new Opening Date may
 * move: they start before it, or follow a Plan that has not started. Read
 * before its version is written: afterwards they already say it.
 */
const readUnconfirmed = (
  client: Pick<Prisma.TransactionClient, '$queryRaw'>,
  openingDate: Date,
  notStartedAfter: Date,
): Promise<UnconfirmedSale[]> => client.$queryRaw<UnconfirmedSale[]>`
    SELECT target, id, client_id AS "clientId", payment_id AS "paymentId",
           intent_id AS "intentId", opening,
           greatest(starts_on, opening) AS "startsOn",
           has_plan_ahead AS "hasPlanAhead"
      FROM (
        SELECT sale.target, sale.id, sale.client_id, sale.payment_id,
               sale.intent_id,
               sale.starts_on
                 + coalesce((SELECT sum(days) FROM booking.freeze_moves
                              WHERE payment_id = sale.payment_id
                                 OR purchase_intent_id = sale.intent_id), 0)::int
                 + coalesce((SELECT sum(days) FROM booking.studio_closure_moves
                              WHERE payment_id = sale.payment_id
                                 OR purchase_intent_id = sale.intent_id), 0)::int
                 + coalesce((SELECT sum(days) FROM booking.health_pause_sale_moves
                              WHERE payment_id = sale.payment_id
                                 OR purchase_intent_id = sale.intent_id), 0)::int
                 AS starts_on,
               ${openingSetSince(Prisma.sql`sale.sold_at`)} AS opening,
               EXISTS (
                 SELECT 1 FROM booking.subscriptions AS s
                  WHERE s.client_id = sale.client_id AND s.state = 'active'
                    AND NOT s.ended_by_void
                    AND s.starts_on > ${notStartedAfter}::date
               ) AS has_plan_ahead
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
     WHERE greatest(starts_on, opening) < ${openingDate}::date OR has_plan_ahead
     ORDER BY target, id`;

/** How many transfers in review would start on the new Opening Date. */
export const countUnconfirmedMoved = async (
  client: Pick<Prisma.TransactionClient, '$queryRaw'>,
  input: SoldBefore,
): Promise<number> =>
  (
    await readUnconfirmed(client, input.openingDate, input.notStartedAfter)
  ).filter(
    ({ target, startsOn }) =>
      target === 'payment' && startsOn < input.openingDate,
  ).length;

/**
 * Moves the Plans already sold, and says every start that changed with them,
 * the sales nobody confirmed yet included.
 */
export const moveSales = async (
  transaction: Prisma.TransactionClient,
  input: MoveInput,
): Promise<StartMove[]> => {
  const { openingDate } = input;
  const startOf = (
    sale: UnconfirmedSale,
    opening: Date | null,
  ): Promise<Date> => {
    const start = latest(sale.startsOn, opening);
    if (opening === null || !sale.hasPlanAhead) return Promise.resolve(start);
    const key =
      sale.paymentId === null
        ? { purchaseIntentId: sale.intentId! }
        : { paymentId: sale.paymentId };
    return followMovedPlan(transaction, key, opening, start);
  };
  const before: { sale: UnconfirmedSale; startsOn: Date }[] = [];
  for (const sale of await readUnconfirmed(
    transaction,
    openingDate,
    input.notStartedAfter,
  )) {
    before.push({ sale, startsOn: await startOf(sale, sale.opening) });
  }
  const sold = await moveSoldPlans(transaction, input);
  // Again: a Freeze the move took off no longer moves what came after it.
  const now = new Map(
    (
      await readUnconfirmed(transaction, openingDate, input.notStartedAfter)
    ).map((sale) => [sale.id, sale]),
  );
  const unconfirmed: StartMove[] = [];
  for (const { sale: read, startsOn: previousStartsOn } of before) {
    const sale = now.get(read.id) ?? read;
    const startsOn = await startOf(sale, latest(openingDate, sale.opening));
    if (startsOn.getTime() === previousStartsOn.getTime()) continue;
    const { target, id, clientId } = sale;
    unconfirmed.push({ target, id, clientId, previousStartsOn, startsOn });
  }
  return [...unconfirmed, ...sold];
};

const isoDay = (value: unknown): number =>
  Date.parse(`${String(value)}T00:00:00.000Z`);

/**
 * The days new Opening Dates added to a sale and to its Plan, as their audit
 * tells: the studio's delay, never a gap of hers.
 */
export const readOpeningDays = async (
  reader: Pick<Prisma.TransactionClient, 'auditRecord'>,
  targets: readonly (string | null)[],
): Promise<number> => {
  const moves = await reader.auditRecord.findMany({
    where: {
      actionCode: saleStartMoved,
      targetId: { in: targets.filter((id) => id !== null) },
    },
    select: { metadata: true },
  });
  return moves.reduce((days, { metadata }) => {
    const move = metadata as { previousStartsOn: string; startsOn: string };
    return (
      days +
      (isoDay(move.startsOn) - isoDay(move.previousStartsOn)) / 86_400_000
    );
  }, 0);
};

export type SoldBefore = { openingDate: Date; notStartedAfter: Date };

/** The move itself, and who saved the new Opening Date. */
export type MoveInput = SoldBefore & { now: Date; actor: AuditActor };

// Two Plans of one Client follow each other from that day, and the next Plan
// follows them by as many days as they would overlap.
const soldPlansMoved = (input: SoldBefore): Prisma.Sql => Prisma.sql`
    WITH sold AS (
      SELECT s.id, s.client_id, s.starts_on, s.ends_on,
             ${input.openingDate}::date - s.starts_on
               + coalesce(sum(s.ends_on - s.starts_on + 1) OVER (
                   PARTITION BY s.client_id ORDER BY s.starts_on, s.id
                   ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING), 0)::int
               AS days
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
    SELECT count(DISTINCT client_id)::int AS plans FROM sold`;
  return row.plans;
};

/**
 * Plans already sold that would start before the new Opening Date start that
 * day and keep their length. One running already stays, and so does a free
 * access, which is no sale. What the Client has after it makes room.
 */
const moveSoldPlans = async (
  transaction: Prisma.TransactionClient,
  input: MoveInput,
): Promise<StartMove[]> => {
  const closed = await readClosedDays(transaction);
  const pauses = await readPausesOfPlansAhead(transaction, input);
  if (closed.size > 0 || pauses.length > 0)
    return moveSoldPlansWithDaysOff(transaction, input, { closed, pauses });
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
