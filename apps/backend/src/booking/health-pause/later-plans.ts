import { addCivilDays } from '../../time/bolivia-time';
import {
  addOpenDaysToStart,
  endAfterOpenDays,
  noClosedDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import type {
  HealthPauseDates,
  HealthPausePlan,
  HealthPauseSale,
} from './plan-health-pause';

const dayMilliseconds = 24 * 60 * 60 * 1_000;
/** A next plan starts at most this long after the current one ends. */
export const renewalWindowDays = 28;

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

/** Days an approved Freeze moved a later plan, or a sale still to confirm. */
export type FreezeMoveFact = {
  freezeId: string;
  /** The plan's id, or the sale's while nobody confirmed it. */
  targetId: string;
  days: number;
};

/** What the Freezes that are going had moved one plan or sale. */
export const movedByFreezes =
  (moves: readonly FreezeMoveFact[] | undefined, going: ReadonlySet<string>) =>
  (targetId: string): number =>
    (moves ?? [])
      .filter((move) => move.targetId === targetId && going.has(move.freezeId))
      .reduce((total, move) => total + move.days, 0);

/**
 * How many days each later plan follows: what the paused plan gained, less
 * what the plans in between lost with a normal pause of theirs. Below zero
 * it comes back, but only what those Freezes had moved it: never before the
 * day it was sold for. A sale comes after all the plans.
 */
export const daysToFollow = (
  laterPlanIds: readonly string[],
  gained: number,
  lostWithFreezes: (planId: string) => number,
  movedByLost: (targetId: string) => number,
): { plans: Map<string, number>; sale: (saleId: string) => number } => {
  const plans = new Map<string, number>();
  const atLeastSold = (id: string, days: number): number =>
    days >= 0 ? days : Math.max(days, -movedByLost(id));
  let days = gained;
  for (const id of laterPlanIds) {
    plans.set(id, atLeastSold(id, days));
    days -= lostWithFreezes(id);
  }
  return { plans, sale: (id) => atLeastSold(id, days) };
};

export type LostWithFreezes = {
  /** By the pause being decided: still counted in the plan's length. */
  now: (planId: string) => number;
  /** By an earlier version of it: already out of the plan's length. */
  before: (planId: string) => number;
  /** Days those Freezes had moved each later plan or sale. */
  moved: (targetId: string) => number;
};

/**
 * Later plans keep their own days and follow the paused one. Every number of
 * days here is of open ones.
 */
export const movePlans = (
  plans: readonly Pick<
    HealthPausePlan,
    'id' | 'kind' | 'startsOn' | 'endsOn'
  >[],
  target: HealthPauseDates & { gained: number },
  lost: LostWithFreezes,
  closed: ClosedDays = noClosedDays,
  /** What each plan's length already left out: differs only while closing. */
  closedBefore: ClosedDays = closed,
): {
  plans: (HealthPauseDates & { id: string })[];
  saleFollows: (saleId: string) => number;
} => {
  const later = laterPaidPlans(plans, target.startsOn);
  const follow = daysToFollow(
    later.map((plan) => plan.id),
    target.gained,
    (id) => lost.now(id) + lost.before(id),
    lost.moved,
  );
  let previousEnd = target.endsOn;
  // While closing: days closed now inside the plans before this one.
  let closing = 0;
  const moved = later.map((plan) => {
    const startsOn = latest(
      addOpenDaysToStart(
        plan.startsOn,
        follow.plans.get(plan.id)! + closing,
        closed,
      ),
      addCivilDays(previousEnd, 1),
    );
    const days = openDaysIn(plan, closedBefore);
    closing += days - openDaysIn(plan, closed);
    // A free access given for closed days alone has no open one.
    const endsOn = latest(
      startsOn,
      endAfterOpenDays(startsOn, days - lost.now(plan.id), closed),
    );
    previousEnd = endsOn;
    return { id: plan.id, startsOn, endsOn };
  });
  return {
    saleFollows: (id) => follow.sale(id) + closing,
    plans: moved,
  };
};

export const moveSales = (
  sales: readonly HealthPauseSale[],
  follows: (saleId: string) => number,
  lastEndsOn: Date,
  closed: ClosedDays = noClosedDays,
): HealthPauseSale[] =>
  sales.flatMap((sale) => {
    const startsOn = earliest(
      latest(
        addOpenDaysToStart(sale.startsOn, follows(sale.id), closed),
        addCivilDays(lastEndsOn, 1),
      ),
      addCivilDays(lastEndsOn, renewalWindowDays),
    );
    return startsOn.getTime() === sale.startsOn.getTime()
      ? []
      : [{ ...sale, startsOn }];
  });
