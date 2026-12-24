import { addCivilDays } from '../../time/bolivia-time';

type PlanDates = { startsOn: Date; endsOn: Date };

/**
 * The first day of the plans that cover her today one after another, null
 * without a plan today. Who comes back after a gap starts again.
 */
export const coveredSince = (
  plans: readonly PlanDates[],
  today: Date,
): Date | null => {
  const current = plans.find(
    (plan) => plan.startsOn <= today && plan.endsOn >= today,
  );
  if (current === undefined) return null;
  let since = current.startsOn;
  const earlier = plans
    .filter((plan) => plan.startsOn < since)
    .sort((left, right) => right.startsOn.getTime() - left.startsOn.getTime());
  for (const plan of earlier) {
    if (addCivilDays(plan.endsOn, 1) < since) break;
    since = plan.startsOn;
  }
  return since;
};
