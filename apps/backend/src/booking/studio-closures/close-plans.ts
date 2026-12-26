import { addCivilDays } from '../../time/bolivia-time';
import { daysFrom, movePlans, moveSales } from '../health-pause/later-plans';
import type { HealthPauseSale } from '../health-pause/plan-health-pause';
import {
  addOpenDays,
  daysOf,
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from './closed-days';

export type ClosingPlan = CivilRange & {
  id: string;
  /** Running with no classes left: it delays nothing behind it. */
  spent?: boolean;
};

export type ClosedPlans = {
  /** Every Plan whose dates change, in order. */
  plans: ClosedPlan[];
  sales: HealthPauseSale[];
  /** Spent Plans that stop on the eve of the next, and the end they had. */
  cuts: { id: string; fullEndsOn: Date; nextId: string; nextStartsOn: Date }[];
};

type ClosedPlan = CivilRange & {
  id: string;
  /** Closed days it gains; none when it only makes room for them. */
  gained: number;
  /** How far its end moved. */
  moved: number;
};

const nothingLost = { now: () => 0, before: () => 0, moved: () => 0 };

type ClosingInput = {
  plans: readonly ClosingPlan[];
  sales: readonly HealthPauseSale[];
  paused: ReadonlySet<number>;
  before: ClosedDays;
  after: ClosedDays;
};

// A Guest Pass may open over a Plan already bought: neither waits for the
// other, so each keeps its own start. A Plan follows the one that ends last
// among those over before it starts.
const inRows = (plans: readonly ClosingPlan[]): ClosingPlan[][] => {
  const rows: ClosingPlan[][] = [];
  const end = (row: ClosingPlan[]): number => row.at(-1)!.endsOn.getTime();
  for (const plan of plans) {
    const row = rows
      .filter((one) => end(one) < plan.startsOn.getTime())
      .sort((one, other) => end(other) - end(one))
      .at(0);
    if (row === undefined) rows.push([plan]);
    else row.push(plan);
  }
  return rows;
};

/**
 * What the days just closed do to the Plans of one Client, running or still
 * to start, and to a sale nobody confirmed yet. The first Plan they reach
 * gains them; the next ones follow it as after a health pause, and gain what
 * is left of the closure when they start inside it.
 *
 * A Plan with no classes left moves nobody (owner, 2026-12-23): it gains its
 * days up to the eve of the next one, and the rest wait in the cut for the
 * day that sale is voided.
 *
 * `paused` are the days of her health pauses and Freezes: they gave her those
 * days already, so from now on the closure does and nothing is added.
 */
export const closePlans = (input: ClosingInput): ClosedPlans => {
  const plans = [...input.plans].sort(
    (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
  );
  const nextOf = (plan: ClosingPlan): ClosingPlan | undefined =>
    plan.spent === true
      ? plans.find(({ startsOn }) => startsOn > plan.endsOn)
      : undefined;
  const rows = inRows(plans.filter((plan) => nextOf(plan) === undefined)).sort(
    (one, other) =>
      one.at(-1)!.endsOn.getTime() - other.at(-1)!.endsOn.getTime(),
  );
  // An unconfirmed sale comes after everything she can still use.
  const before = rows.filter((row) => row.at(-1)!.spent !== true).at(-1);
  const closed = rows.map((row) =>
    closeRow({
      ...input,
      plans: row,
      sales: row === before ? input.sales : [],
    }),
  );
  const moved = closed.flatMap((row) => row.plans);
  const cuts: ClosedPlans['cuts'] = [];
  for (const plan of plans) {
    const next = nextOf(plan);
    if (next === undefined) continue;
    const [full] = closeRow({ ...input, plans: [plan], sales: [] }).plans;
    if (full === undefined) continue;
    const { startsOn } = moved.find(({ id }) => id === next.id) ?? next;
    const eve = addCivilDays(startsOn, -1);
    if (full.endsOn <= eve) {
      moved.push(full);
      continue;
    }
    cuts.push({
      id: plan.id,
      fullEndsOn: full.endsOn,
      nextId: next.id,
      nextStartsOn: startsOn,
    });
    const days = daysFrom(plan.endsOn, eve);
    if (days > 0) {
      const gained = Math.min(full.gained, days);
      moved.push({ ...full, endsOn: eve, gained, moved: days });
    }
  }
  return {
    plans: moved.sort(
      (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
    ),
    sales: closed.flatMap((row) => row.sales),
    cuts,
  };
};

const closeRow = (
  input: ClosingInput,
): Pick<ClosedPlans, 'plans' | 'sales'> => {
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
