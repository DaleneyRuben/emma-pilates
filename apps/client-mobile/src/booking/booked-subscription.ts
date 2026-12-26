import type { ClientSubscriptionDto, ClientSubscriptionSummaryDto } from "@pilates/api-contracts";

type SubscriptionView = Pick<ClientSubscriptionDto, "subscription" | "nextSubscription">;

/**
 * AFT-016 (owner, 2026-12-16): whether she holds a paid Plan in force, the
 * one a cancellation returns a class to. A Guest Pass is not one. Pass a
 * view only once it is read: an unread one is not «no plan».
 */
export function holdsPaidPlan(
  view: Pick<ClientSubscriptionDto, "status" | "subscription"> | null | undefined,
): boolean {
  return (
    view != null &&
    (view.status === "active" || view.status === "expiring_soon") &&
    view.subscription != null &&
    !isGuestPass(view.subscription)
  );
}

/**
 * The Subscription a Booking consumed, which is not always the one in force
 * today: a Plan bought over a Guest Pass starts after its class (FIX-019) and
 * covers the classes from then on. Owner's iPhone, 2026-11-28: each of those
 * bookings confirmed «Usaste tu clase de invitada». Without the API's id (a server
 * older than 1.3.1), the one in force today, as before. Null when neither
 * Subscription she holds is the one named.
 */
export function bookedSubscription(
  view: SubscriptionView | null,
  subscriptionId: string | undefined,
): ClientSubscriptionSummaryDto | null {
  if (view === null) return null;
  if (subscriptionId === undefined) return view.subscription ?? null;
  return (
    [view.subscription, view.nextSubscription].find(
      (subscription) => subscription?.id === subscriptionId,
    ) ?? null
  );
}

/** The server keeps the pass's older name; she reads «Clase de invitada». */
const serverPassName = "Pase de invitada";

export function shownPlanName(planName: string): string {
  return planName === serverPassName ? "Clase de invitada" : planName;
}

export function isGuestPass(subscription: ClientSubscriptionSummaryDto | null): boolean {
  return (
    subscription !== null &&
    (subscription.guestPass !== undefined || subscription.planName === serverPassName)
  );
}
