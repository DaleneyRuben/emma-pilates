import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentMethod,
  PaymentState,
  SubscriptionState,
} from '../../generated/prisma/enums';
import { addCivilDays } from '../../time/bolivia-time';
import {
  endAfterOpenDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import type { SoldBefore, StartMove } from './opening-date-moves';

const latest = (one: Date, other: Date): Date => (one > other ? one : other);

/**
 * The same move as the one in SQL, when the studio also closed some days
 * (booking ADR-0024): each Plan keeps its open days, so it leaves behind the
 * closed ones it no longer covers and gains those it now does.
 */
export const moveSoldPlansWithClosures = async (
  transaction: Prisma.TransactionClient,
  input: SoldBefore & { now: Date },
  closed: ClosedDays,
): Promise<StartMove[]> => {
  const { openingDate, notStartedAfter } = input;
  const live = {
    state: SubscriptionState.ACTIVE,
    endedByVoid: false,
  } as const;
  const soldBefore = {
    ...live,
    startsOn: { gt: notStartedAfter, lt: openingDate },
    payment: {
      state: PaymentState.CONFIRMED,
      method: { not: PaymentMethod.COURTESY },
    },
  };
  const sold = await transaction.subscription.findMany({
    where: soldBefore,
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: { id: true, clientId: true, startsOn: true, endsOn: true },
  });
  const soldIds = new Set(sold.map(({ id }) => id));
  const next = await transaction.subscription.findMany({
    where: {
      ...live,
      clientId: { in: [...new Set(sold.map(({ clientId }) => clientId))] },
      id: { notIn: [...soldIds] },
      startsOn: { gt: notStartedAfter },
    },
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: { id: true, clientId: true, startsOn: true, endsOn: true },
  });
  const lastEnds = new Map<string, { before: Date; after: Date }>();
  const moves: StartMove[] = [];
  for (const plan of [...sold, ...next]) {
    const { id, clientId, startsOn: previousStartsOn } = plan;
    const last = lastEnds.get(clientId);
    // A free access she already had running beside them is not in the way.
    if (!soldIds.has(id) && previousStartsOn <= last!.before) continue;
    const startsOn = soldIds.has(id)
      ? last === undefined
        ? openingDate
        : addCivilDays(last.after, 1)
      : latest(previousStartsOn, addCivilDays(last!.after, 1));
    const moved = startsOn.getTime() !== previousStartsOn.getTime();
    const endsOn = moved
      ? latest(
          startsOn,
          endAfterOpenDays(startsOn, openDaysIn(plan, closed), closed),
        )
      : plan.endsOn;
    lastEnds.set(clientId, { before: plan.endsOn, after: endsOn });
    if (!moved) continue;
    await transaction.subscription.update({
      where: { id },
      data: { startsOn, endsOn },
    });
    moves.push({
      target: 'subscription',
      id,
      clientId,
      previousStartsOn,
      startsOn,
    });
  }
  return moves;
};
