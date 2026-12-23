import type { ClientSubscriptionDto, ClientSubscriptionSummaryDto } from "@pilates/api-contracts";

/**
 * Walkthrough n.º 61: live extra classes (a gift, an invitation, a courtesy)
 * count with the Plan's own, and the card says where they come from.
 */
export function planClasses(
  subscription: Pick<ClientSubscriptionSummaryDto, "remainingClassAllowance" | "extraClasses">,
): { left: number; breakdown: string | null } {
  const own = subscription.remainingClassAllowance;
  const extra = subscription.extraClasses ?? 0;
  return extra > 0
    ? { left: own + extra, breakdown: `${own} del plan + ${extra} de regalo` }
    : { left: own, breakdown: null };
}

type CountedPlan = Pick<
  ClientSubscriptionSummaryDto,
  "extraClasses" | "originalClassAllowance" | "remainingClassAllowance"
>;

/**
 * The ring's «35 de 36», the same on Inicio, Perfil and Mi plan. An ended Plan
 * has nothing left to book, whatever she did not use (C12b).
 */
export function planCount(
  subscription: CountedPlan,
  status: ClientSubscriptionDto["status"] | null,
): { left: number; of: number; breakdown: string | null } {
  if (status === "expired") {
    return { left: 0, of: subscription.originalClassAllowance, breakdown: null };
  }
  return {
    ...planClasses(subscription),
    of: subscription.originalClassAllowance + (subscription.extraClasses ?? 0),
  };
}
