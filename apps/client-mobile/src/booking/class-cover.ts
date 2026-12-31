import type { ClientSubscriptionDto } from "@pilates/api-contracts";
import { boliviaCivilDate, planEndBefore } from "@pilates/mobile-core";

import { holdsPaidPlan, isGuestPass } from "./booked-subscription";
import { pausedDays, pauseOn } from "./paused-days";
import { usesLine } from "./session-detail-copy";

/** What a class would use of hers: her Plan, the next one or her Guest Pass. */
export const classCover = (view: ClientSubscriptionDto | null, startsAt: string) => {
  const classDay = boliviaCivilDate(new Date(startsAt));
  const subscription = view?.subscription ?? null;
  const hasPlan =
    view !== null &&
    (view.status === "active" || view.status === "expiring_soon") &&
    subscription !== null;
  // A spent Guest Pass covers no other class (walkthrough n.º 57).
  const spentGuestPass = (subscription?.guestPass?.usedClassStartsAt ?? null) !== null;
  // The Plan bought after it covers a class from its start, as the server
  // books against the Subscription that covers the class's day.
  const next = view?.nextSubscription;
  const nextCovers = next != null && next.remainingClassAllowance > 0 && classDay >= next.startsOn;
  // Audit V02-05: her Plan ends before the class, whatever it has left.
  const planEnd = hasPlan ? planEndBefore(view, classDay, boliviaCivilDate(new Date())) : null;
  return {
    classDay,
    planEnd,
    // Walkthrough finding 53 (owner 2026-11-08): the server refuses a Booking
    // or a waitlist entry inside an approved Freeze, so say it before the tap,
    // with the last day of the one that holds the class.
    pausedUntil: pauseOn(classDay, pausedDays(view, classDay))?.endsOn ?? null,
    // C04z4, C04k6: the class falls on her Guest Pass, before any Plan bought over it.
    guestClass:
      view !== null &&
      !holdsPaidPlan(view) &&
      isGuestPass(subscription) &&
      (next == null || classDay < next.startsOn),
    hasAllowance:
      hasPlan &&
      planEnd === null &&
      (nextCovers ||
        (!spentGuestPass &&
          (subscription.remainingClassAllowance > 0 ||
            (subscription.extraClassesLine ?? null) !== null))),
    hasPlan,
    paidPlan: view === null ? undefined : holdsPaidPlan(view) || nextCovers,
    // A paid Plan covering the day books first (owner, 2026-11-28). C04u keeps
    // the guest line; C04t (OQ-5) only the last class; C04 nothing else.
    usesNote: nextCovers
      ? usesLine(next)
      : subscription?.guestPass?.usedClassStartsAt === null
        ? "Es tu clase gratis de invitada"
        : usesLine(subscription),
  };
};
