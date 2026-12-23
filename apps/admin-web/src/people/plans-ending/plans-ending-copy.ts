import type { PlanEndingDto } from "@pilates/api-contracts";
import { addDays } from "../../lib/bolivia-time";

/**
 * «6 planes terminan en 30 días». Who is listed only for having two classes or
 * fewer, with a plan that ends later, is not one of them.
 */
export const endWithin30Days = (
  plans: readonly PlanEndingDto[],
  today: string,
): string => {
  const limit = addDays(today, 30);
  const count = plans.filter((plan) => plan.planEndsOn <= limit).length;
  return count === 1
    ? "1 plan termina en 30 días"
    : `${count} planes terminan en 30 días`;
};
