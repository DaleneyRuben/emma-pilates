import type { AdminClientDetailDto } from "@pilates/api-contracts";

/** Her Plan runs until its last day: «por vencer» is still active. */
export const hasActivePlan = ({
  status,
}: AdminClientDetailDto["subscription"]): boolean =>
  status === "active" || status === "expiring_soon";
