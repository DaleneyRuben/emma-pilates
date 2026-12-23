import { daysFrom, movePlans, moveSales } from '../health-pause/later-plans';
import type { HealthPauseSale } from '../health-pause/plan-health-pause';
import {
  addOpenDays,
  daysOf,
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from './closed-days';

export type ClosingPlan = CivilRange & { id: string };

export type ClosedPlans = {
  /** Every Plan whose dates change, in order. */
  plans: (ClosingPlan & {
    /** Closed days it gains; none when it only makes room for them. */
    gained: number;
    /** How far its end moved. */
    moved: number;
  })[];
  sales: HealthPauseSale[];
};

const nothingLost = { now: () => 0, before: () => 0, moved: () => 0 };

/**
 * What the days just closed do to the Plans of one Client, running or still
 * to start, and to a sale nobody confirmed yet. The first Plan they reach
 * gains them; the next ones follow it as after a health pause, and gain what
 * is left of the closure when they start inside it.
 *
 * `paused` are the days of her health pauses and Freezes: they gave her those
 * days already, so from now on the closure does and nothing is added.
 */
export const closePlans = (input: {
  plans: readonly ClosingPlan[];
  sales: readonly HealthPauseSale[];
  paused: ReadonlySet<number>;
  before: ClosedDays;
  after: ClosedDays;
}): ClosedPlans => {
  const { before, after, paused } = input;
  const added = [...after].filter((day) => !before.has(day));
  const firstAdded = Math.min(...added);
  const plans = [...input.plans]
    .filter((plan) => plan.endsOn.getTime() >= firstAdded)
    .sort((one, other) => one.startsOn.getTime() - other.startsOn.getTime());
  const first = plans[0];
  if (first === undefined) return { plans: [], sales: [] };

  // The days each Plan's length already leaves out.
  const credited: ClosedDays = new Set([
    ...before,
    ...added.filter((day) => paused.has(day)),
  ]);
  const gainedIn = (range: CivilRange): number =>
    openDaysIn(range, credited) - openDaysIn(range, after);
  const firstGained = gainedIn(first);
  const firstEnd = addOpenDays(first.endsOn, firstGained, after);
  const later = movePlans(
    // A courtesy waiting its turn makes room as a sold Plan does.
    plans.map((plan) => ({ ...plan, kind: 'paid' as const })),
    {
      startsOn: first.startsOn,
      endsOn: firstEnd,
      gained: firstGained,
    },
    nothingLost,
    after,
    credited,
  );
  const moved = [
    { id: first.id, startsOn: first.startsOn, endsOn: firstEnd },
    ...later.plans,
  ].flatMap((plan) => {
    const old = plans.find(({ id }) => id === plan.id)!;
    const gained = gainedIn(plan);
    const stays =
      plan.startsOn.getTime() === old.startsOn.getTime() && gained === 0;
    return stays
      ? []
      : [{ ...plan, gained, moved: daysFrom(old.endsOn, plan.endsOn) }];
  });

  const lastOld = plans.at(-1)!;
  const last = moved.find(({ id }) => id === lastOld.id);
  return {
    plans: moved,
    // A renewal that cuts her Plan short, bought with no classes left, keeps
    // its day: it gains the closed days itself once confirmed.
    sales:
      last === undefined
        ? []
        : moveSales(
            input.sales.filter((sale) => sale.startsOn > lastOld.endsOn),
            later.saleFollows,
            last.endsOn,
            after,
          ),
  };
};

/** The days of the closure no earlier one had given. */
export const daysToGive = (closure: CivilRange, before: ClosedDays): number[] =>
  daysOf(closure).filter((day) => !before.has(day));
