import { addCivilDays } from '../../time/bolivia-time';
import type {
  HealthPauseDates,
  HealthPausePlan,
  HealthPauseSale,
} from './plan-health-pause';

const dayMilliseconds = 24 * 60 * 60 * 1_000;
/** A next plan starts at most this long after the current one ends. */
const renewalWindowDays = 28;

export const daysFrom = (from: Date, until: Date): number =>
  Math.round((until.getTime() - from.getTime()) / dayMilliseconds);

const latest = (one: Date, other: Date): Date => (one > other ? one : other);
const earliest = (one: Date, other: Date): Date => (one < other ? one : other);

/** The paid plans after the paused one, in order. */
export const laterPaidPlans = <
  Plan extends { startsOn: Date; kind: HealthPausePlan['kind'] },
>(
  plans: readonly Plan[],
  pausedPlanStart: Date,
): Plan[] =>
  plans
    .filter((plan) => plan.kind === 'paid' && plan.startsOn > pausedPlanStart)
    .sort((one, other) => one.startsOn.getTime() - other.startsOn.getTime());

/**
 * How many days each later plan follows: what the paused plan gained, less
 * what the plans in between lost with a normal pause of theirs. The last
 * number is for a sale that comes after all of them.
 */
export const daysToFollow = (
  laterPlanIds: readonly string[],
  gained: number,
  lostWithFreezes: (planId: string) => number,
): { plans: Map<string, number>; sales: number } => {
  const plans = new Map<string, number>();
  let days = gained;
  for (const id of laterPlanIds) {
    plans.set(id, days);
    days = Math.max(0, days - lostWithFreezes(id));
  }
  return { plans, sales: days };
};

export type LostWithFreezes = {
  /** By the pause being decided: still counted in the plan's length. */
  now: (planId: string) => number;
  /** By an earlier version of it: already out of the plan's length. */
  before: (planId: string) => number;
};

/** Later plans keep their own days and follow the paused one. */
export const movePlans = (
  plans: readonly HealthPausePlan[],
  target: HealthPauseDates & { gained: number },
  lost: LostWithFreezes,
): { plans: (HealthPauseDates & { id: string })[]; salesFollow: number } => {
  const later = laterPaidPlans(plans, target.startsOn);
  const follow = daysToFollow(
    later.map((plan) => plan.id),
    target.gained,
    (id) => lost.now(id) + lost.before(id),
  );
  let previousEnd = target.endsOn;
  return {
    salesFollow: follow.sales,
    plans: later.map((plan) => {
      const startsOn = latest(
        addCivilDays(plan.startsOn, follow.plans.get(plan.id)!),
        addCivilDays(previousEnd, 1),
      );
      const endsOn = addCivilDays(
        startsOn,
        daysFrom(plan.startsOn, plan.endsOn) - lost.now(plan.id),
      );
      previousEnd = endsOn;
      return { id: plan.id, startsOn, endsOn };
    }),
  };
};

export const moveSales = (
  sales: readonly HealthPauseSale[],
  days: number,
  lastEndsOn: Date,
): HealthPauseSale[] =>
  sales.flatMap((sale) => {
    const startsOn = earliest(
      latest(addCivilDays(sale.startsOn, days), addCivilDays(lastEndsOn, 1)),
      addCivilDays(lastEndsOn, renewalWindowDays),
    );
    return startsOn.getTime() === sale.startsOn.getTime()
      ? []
      : [{ ...sale, startsOn }];
  });
