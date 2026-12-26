import { addCivilDays } from '../../time/bolivia-time';
import {
  endAfterOpenDays,
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from '../studio-closures/closed-days';

export type PaidPlan = CivilRange & { id: string };

/** Plans at one moment, and the days she could not book on any of them. */
export type PaidDays = {
  plans: readonly PaidPlan[];
  /** Closed by the studio or paused, whichever plan has the pause. */
  daysOff: ClosedDays;
};

const latest = (one: Date, other: Date): Date => (one > other ? one : other);
const earliest = (one: Date, other: Date): Date => (one < other ? one : other);

// It keeps its place behind the one before it, and never goes further back
// than the day it was sold for.
const startBehind = (
  plan: PaidPlan,
  previous: { was: Date; is: Date } | null,
  soldFor: Date | undefined,
): Date => {
  if (previous === null) return plan.startsOn;
  const next = addCivilDays(previous.is, 1);
  if (plan.startsOn <= previous.is) return next;
  return plan.startsOn.getTime() === addCivilDays(previous.was, 1).getTime()
    ? latest(next, earliest(plan.startsOn, soldFor ?? plan.startsOn))
    : plan.startsOn;
};

/**
 * Two plans in a row share a limit, and a pause around it may pass from one
 * to the other when something moves them. Nobody lost a day of the total, but
 * one plan would have fewer than she paid for: each gets back the days it had.
 *
 * Answers the plans whose dates change. None does unless one ended short. A
 * plan a sale cut keeps its end: what it lost is that sale's to give back.
 */
export const keepPaidDays = (
  before: PaidDays,
  after: PaidDays,
  facts: {
    cut: ReadonlySet<string>;
    soldFor: ReadonlyMap<string, Date>;
  },
): PaidPlan[] => {
  const paid = new Map(
    before.plans
      .filter(({ id }) => !facts.cut.has(id))
      .map((plan) => [plan.id, openDaysIn(plan, before.daysOff)] as const),
  );
  const left = (plan: CivilRange): number => openDaysIn(plan, after.daysOff);
  if (!after.plans.some((plan) => left(plan) < (paid.get(plan.id) ?? 0))) {
    return [];
  }
  let previous: { was: Date; is: Date } | null = null;
  const changed: PaidPlan[] = [];
  for (const plan of [...after.plans].sort(
    (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
  )) {
    const startsOn = startBehind(plan, previous, facts.soldFor.get(plan.id));
    const days = paid.get(plan.id) ?? left(plan);
    const stays =
      startsOn.getTime() === plan.startsOn.getTime() && left(plan) === days;
    const endsOn = stays
      ? plan.endsOn
      : latest(startsOn, endAfterOpenDays(startsOn, days, after.daysOff));
    if (!stays) changed.push({ id: plan.id, startsOn, endsOn });
    previous = { was: plan.endsOn, is: endsOn };
  }
  return changed;
};
