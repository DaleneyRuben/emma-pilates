import { addCivilDays } from '../../time/bolivia-time';
import {
  addOpenDays,
  addOpenDaysToStart,
  noClosedDays,
} from '../studio-closures/closed-days';
import { movedByFreezes, movePlans, renewalWindowDays } from './later-plans';
import type {
  HealthPauseDates,
  HealthPauseFacts,
  HealthPauseSale,
} from './plan-health-pause';

/** An approved Freeze the pause had removed and that comes back with it off. */
export type RestoredFreeze = {
  freezeId: string;
  subscriptionId: string;
  days: number;
};

/**
 * Every plan and sale once the pause is taken off. A Freeze that comes back
 * brings its days with it, to its own plan; what one that does not come back
 * had moved after its plan is undone.
 */
export const withoutHealthPause = (
  facts: HealthPauseFacts,
  pausedPlanId: string,
  restored: readonly RestoredFreeze[],
): {
  planDates: Map<string, HealthPauseDates>;
  sales: HealthPauseSale[];
} => {
  const closed = facts.closedDays ?? noClosedDays;
  const restoredDays = (planId: string): number =>
    restored
      .filter((freeze) => freeze.subscriptionId === planId)
      .reduce((total, freeze) => total + freeze.days, 0);
  const lost = (planId: string): number =>
    (facts.withdrawnFreezeDays?.get(planId) ?? 0) - restoredDays(planId);
  const back = new Set(restored.map((freeze) => freeze.freezeId));
  const gone = new Set(
    (facts.withdrawnFreezes ?? []).filter((id) => !back.has(id)),
  );
  const plans = facts.plans.map((plan) => ({
    ...plan,
    endsOn: addOpenDays(plan.endsOn, restoredDays(plan.id), closed),
  }));
  const paused = plans.find((plan) => plan.id === pausedPlanId)!;
  const later = movePlans(
    plans,
    {
      startsOn: paused.startsOn,
      endsOn: paused.endsOn,
      gained: -lost(pausedPlanId),
    },
    {
      now: () => 0,
      before: lost,
      moved: movedByFreezes(facts.freezeMoves, gone),
    },
    closed,
  );
  // The latest start its confirmation accepts. There is no earliest one here:
  // a renewal may start before the plan ends when no class was left.
  const latestStart = addCivilDays(
    later.plans.at(-1)?.endsOn ?? paused.endsOn,
    renewalWindowDays,
  );
  return {
    planDates: new Map<string, HealthPauseDates>([
      ...plans.map((plan) => [plan.id, plan] as const),
      ...later.plans.map((plan) => [plan.id, plan] as const),
    ]),
    sales: facts.sales.map((sale) => {
      const startsOn = addOpenDaysToStart(
        sale.startsOn,
        later.saleFollows(sale.id),
        closed,
      );
      return {
        ...sale,
        startsOn: startsOn > latestStart ? latestStart : startsOn,
      };
    }),
  };
};
