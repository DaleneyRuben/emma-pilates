import type { Prisma } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import {
  daysOf,
  endAfterOpenDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { movePlans } from '../studio-closures/move-plans';
import type { MoveInput, StartMove } from './opening-date-moves';
import {
  settlePausesAtOpening,
  type MovedPlan,
  type PauseAhead,
} from './opening-date-pauses';

const latest = (one: Date, other: Date): Date => (one > other ? one : other);

/**
 * The same move as the one in SQL, when the studio also closed some days
 * (booking ADR-0024) or somebody has a pause (ADR-0010, ADR-0017): each Plan
 * keeps the days she can book, so it leaves behind the closed and paused ones
 * it no longer covers and gains those it now does.
 */
export const moveSoldPlansWithDaysOff = async (
  transaction: Prisma.TransactionClient,
  input: MoveInput,
  { closed, pauses }: { closed: ClosedDays; pauses: readonly PauseAhead[] },
): Promise<StartMove[]> => {
  const { openingDate, notStartedAfter } = input;
  // In SQL, as without closures: the store-review wall hides Plans from a
  // Prisma read, and theirs start with the studio too.
  const plans = await transaction.$queryRaw<
    (Pick<StartMove, 'id' | 'clientId' | 'startsOn'> & {
      endsOn: Date;
      paid: boolean;
      sold: boolean;
    })[]
  >`
    WITH ahead AS (
      SELECT s.id, s.client_id, s.starts_on, s.ends_on,
             coalesce(p.method <> 'courtesy', false) AS paid,
             coalesce(p.state = 'confirmed' AND p.method <> 'courtesy', false)
               AND s.starts_on < ${openingDate}::date AS sold
        FROM booking.subscriptions AS s
        LEFT JOIN booking.payments AS p ON p.id = s.payment_id
       WHERE s.state = 'active' AND NOT s.ended_by_void
         AND s.starts_on > ${notStartedAfter}::date
    )
    SELECT id, client_id AS "clientId", starts_on AS "startsOn",
           ends_on AS "endsOn", paid, sold
      FROM ahead
     WHERE client_id IN (SELECT client_id FROM ahead WHERE sold)
     ORDER BY sold DESC, starts_on, id`;
  const pausesOf = new Map<string, PauseAhead[]>();
  for (const pause of pauses) {
    const { clientId } = pause;
    pausesOf.set(clientId, [...(pausesOf.get(clientId) ?? []), pause]);
  }
  // A paused day is no day of a paid Plan; free access has no pauses.
  const daysOffOf = ({
    clientId,
    paid,
  }: {
    clientId: string;
    paid: boolean;
  }) =>
    paid && pausesOf.has(clientId)
      ? new Set([...closed, ...pausesOf.get(clientId)!.flatMap(daysOf)])
      : closed;
  const lastEnds = new Map<string, { before: Date; after: Date }>();
  const moves: StartMove[] = [];
  const planDays: MovedPlan[] = [];
  for (const plan of plans) {
    const { id, clientId, sold, startsOn: previousStartsOn } = plan;
    const last = lastEnds.get(clientId);
    // A free access she already had running beside them is not in the way.
    if (!sold && previousStartsOn <= last!.before) continue;
    const startsOn = sold
      ? last === undefined
        ? openingDate
        : addCivilDays(last.after, 1)
      : latest(previousStartsOn, addCivilDays(last!.after, 1));
    const moved = startsOn.getTime() !== previousStartsOn.getTime();
    const daysOff = daysOffOf(plan);
    const endsOn = moved
      ? latest(
          startsOn,
          endAfterOpenDays(startsOn, openDaysIn(plan, daysOff), daysOff),
        )
      : plan.endsOn;
    lastEnds.set(clientId, { before: plan.endsOn, after: endsOn });
    if (!moved) continue;
    planDays.push({
      id,
      clientId,
      paid: plan.paid,
      startsOn,
      endsOn,
      previousEndsOn: plan.endsOn,
    });
    moves.push({
      target: 'subscription',
      id,
      clientId,
      previousStartsOn,
      startsOn,
    });
  }
  await movePlans(transaction, planDays, input.now);
  await settlePausesAtOpening(
    transaction,
    { ...input, pauses, closed },
    planDays,
  );
  return moves;
};
