import type { Prisma } from '../../generated/prisma/client';
import {
  datesKeepingPaidDays,
  readDaysOffOf,
} from '../payments/paid-days-of-client';
import {
  daysOf,
  noClosedDays,
  type CivilRange,
} from '../studio-closures/closed-days';
import type { LoadedHealthPause } from './load-health-pause';
import {
  planHealthPauseRemoval,
  type HealthPauseDates,
  type HealthPauseFreezeEffect,
  type HealthPauseReturn,
} from './plan-health-pause';

/** Her pauses once the one under decision is in, or out. */
export const pausesAfter = (
  { facts }: LoadedHealthPause,
  changes: {
    pause?: CivilRange;
    effects?: readonly HealthPauseFreezeEffect[];
    restored?: readonly CivilRange[];
  },
): CivilRange[] => {
  const effectOf = new Map(
    (changes.effects ?? []).map((effect) => [effect.id, effect] as const),
  );
  return [
    ...facts.otherPauses,
    ...(changes.pause === undefined ? [] : [changes.pause]),
    ...(changes.restored ?? []),
    ...facts.freezes.flatMap((freeze): CivilRange[] => {
      const effect = effectOf.get(freeze.id);
      if (freeze.state !== 'approved' || effect?.effect === 'withdrawn') {
        return [];
      }
      return [effect === undefined ? freeze : { ...freeze, ...effect }];
    }),
  ];
};

/**
 * What a decision does to the paused plan and to those after it, so that each
 * keeps the days she paid for. Nothing for most: only two plans in a row with
 * another pause around their limit need it.
 */
export const decidePaidDays = async (
  transaction: Prisma.TransactionClient,
  input: {
    clientId: string;
    subscriptionId: string;
    loaded: LoadedHealthPause;
    planDates: ReadonlyMap<string, HealthPauseDates>;
    pauses: readonly CivilRange[];
  },
): Promise<(HealthPauseDates & { id: string })[]> => {
  const { facts, stored } = input.loaded;
  const closed = facts.closedDays ?? noClosedDays;
  const first = input.planDates.get(input.subscriptionId)!.startsOn;
  const own = facts.plans.filter(
    ({ id, kind, startsOn }) =>
      kind === 'paid' && (id === input.subscriptionId || startsOn > first),
  );
  if (own.length < 2) return [];
  return datesKeepingPaidDays(
    transaction,
    {
      plans: own.map(({ id }) => ({ id, ...stored.get(id)! })),
      daysOff: await readDaysOffOf(transaction, input.clientId, closed),
    },
    {
      plans: own.map(({ id }) => ({ id, ...input.planDates.get(id)! })),
      daysOff: new Set([...closed, ...input.pauses.flatMap(daysOf)]),
    },
  );
};

/** With the classes left on days their plan no longer covers. */
export const withUncovered = (
  returned: readonly HealthPauseReturn[],
  { facts }: LoadedHealthPause,
  planDates: ReadonlyMap<string, HealthPauseDates>,
): HealthPauseReturn[] => {
  const already = new Set(returned.map(({ bookingId }) => bookingId));
  return [
    ...returned,
    ...planHealthPauseRemoval({
      ...facts,
      plans: facts.plans.map((plan) => ({
        ...plan,
        ...planDates.get(plan.id),
      })),
    }).filter(({ bookingId }) => !already.has(bookingId)),
  ];
};
