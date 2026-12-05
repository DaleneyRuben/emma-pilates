// booking ADR-0005: a Plan lasts 30, 60, or 90 days. Booking ADR-0016: its
// Recommended weekly classes is advice from 1 to 7, on any Plan.
export const planDurationDays = [30, 60, 90] as const;
export const recommendedWeeklyClassesRange = { min: 1, max: 7 } as const;
export const planBadgeMaxLength = 20;

export type PlanDurationDays = (typeof planDurationDays)[number];

const isOneOf = <Value extends number>(
  values: readonly Value[],
  value: number,
): value is Value => (values as readonly number[]).includes(value);

export const isValidPlanValidity = (plan: {
  durationDays: number;
  recommendedWeeklyClasses: number | null;
  badge: string | null;
}): boolean =>
  isOneOf(planDurationDays, plan.durationDays) &&
  (plan.recommendedWeeklyClasses === null ||
    (Number.isInteger(plan.recommendedWeeklyClasses) &&
      plan.recommendedWeeklyClasses >= recommendedWeeklyClassesRange.min &&
      plan.recommendedWeeklyClasses <= recommendedWeeklyClassesRange.max)) &&
  (plan.badge === null ||
    (plan.badge.trim() !== '' &&
      plan.badge.trim().length <= planBadgeMaxLength));

// ADR-0016: store builds still read `durationMonths`; 30, 60, and 90 days
// read as 1, 2, and 3 months there.
export const deprecatedDurationMonths = (durationDays: number): number =>
  Math.round(durationDays / 30);
