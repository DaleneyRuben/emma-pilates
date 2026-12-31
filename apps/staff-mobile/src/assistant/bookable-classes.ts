import type { ClientOverviewDto } from "@pilates/api-contracts";
import {
  addCivilDays,
  boliviaCivilDate,
  bookingOpensOn,
  planEndBefore,
  planToStart,
} from "@pilates/mobile-core";

type SubscriptionView = ClientOverviewDto["subscription"];

/**
 * The classes she can still book: the plan's own plus the live extra ones,
 * which the backend spends once the plan's run out (booking ADR-0013).
 */
export function bookableClasses(
  subscription: SubscriptionView["subscription"] | null | undefined,
): number {
  if (subscription === null || subscription === undefined) return 0;
  return subscription.remainingClassAllowance + (subscription.extraClasses ?? 0);
}

/** An active (or about to end) Plan with something left to book. */
export function canBookFor(view: SubscriptionView | null | undefined): boolean {
  if (view === null || view === undefined) return false;
  const active = view.status === "active" || view.status === "expiring_soon";
  return active && bookableClasses(view.subscription) > 0;
}

/**
 * The Plan a class of that day would use: the next one, already paid, from its
 * first day with classes in it (as the client app's class-cover.ts); else the
 * one in force.
 */
function planFor(
  view: SubscriptionView,
  classStartsAt: string,
): SubscriptionView["subscription"] | undefined {
  const next = view.nextSubscription;
  return next != null &&
    bookableClasses(next) > 0 &&
    boliviaCivilDate(new Date(classStartsAt)) >= next.startsOn
    ? next
    : view.subscription;
}

/** Audit V02-05: her Plan in force has classes and ends before this one. */
function planEndOf(view: SubscriptionView | null | undefined, classStartsAt: string) {
  if (view == null || planToStart(view) !== null) return null;
  return planEndBefore(
    view,
    boliviaCivilDate(new Date(classStartsAt)),
    boliviaCivilDate(new Date()),
  );
}

/** The last day of her Plan when the class comes after it and no other Plan is paid. */
export function planEndsBefore(
  view: SubscriptionView | null | undefined,
  classStartsAt: string,
): string | null {
  const end = planEndOf(view, classStartsAt);
  return end === null || end.nextStartsOn !== null ? null : end.endsOn;
}

/** Whether a Plan of hers has a class for this one. */
export function canBookClass(
  view: SubscriptionView | null | undefined,
  classStartsAt: string,
): boolean {
  return (
    view != null &&
    planEndOf(view, classStartsAt) === null &&
    canBookFor({ ...view, subscription: planFor(view, classStartsAt) })
  );
}

/**
 * Whether she can wait for a place in this class: a Plan of hers covers its
 * day, with or without classes left (booking CONTEXT.md, Waitlist).
 */
export function canJoinWaitlist(
  view: SubscriptionView | null | undefined,
  classStartsAt: string,
): boolean {
  if (canBookClass(view, classStartsAt)) return true;
  if (view == null || (view.status !== "active" && view.status !== "expiring_soon")) return false;
  const plan = planFor(view, classStartsAt);
  if (plan == null || (plan.guestPass?.usedClassStartsAt ?? null) !== null) return false;
  // A Plan read before it ended says nothing of today, as in `planEndBefore`.
  return (
    boliviaCivilDate(new Date(classStartsAt)) <= plan.endsOn ||
    plan.endsOn < boliviaCivilDate(new Date())
  );
}

/** The count beside her name for this class, from the Plan it would use. */
export function classesLeftFor(view: SubscriptionView, classStartsAt: string): string | undefined {
  return classesLeftLabel(planFor(view, classStartsAt));
}

/** Whether she can book some class today: one of either Plan inside the booking window. */
export function canBookNow(
  view: SubscriptionView | null | undefined,
  windowDays: number,
  now = new Date(),
): boolean {
  if (canBookFor(view) && planOpensOn(view, windowDays, now) === null) return true;
  // A Plan yet to start comes in both fields and was answered above.
  const next = planToStart(view) === null ? view?.nextSubscription : null;
  return (
    view != null &&
    next != null &&
    canBookFor({ ...view, subscription: next }) &&
    bookingOpensOn(next.startsOn, windowDays) <= boliviaCivilDate(now)
  );
}

/** The day after an approved pause her Plan to start begins with; its first days are not hers to book. */
export function planBackOn(view: SubscriptionView | null | undefined): string | null {
  const ahead = planToStart(view);
  const freeze = view?.freeze;
  if (ahead === null || freeze == null || freeze.state !== "approved") return null;
  return freeze.startsOn <= ahead.startsOn && freeze.endsOn >= ahead.startsOn
    ? addCivilDays(freeze.endsOn, 1)
    : null;
}

/** The day booking opens for her when her Plan starts later and none of its classes can be booked yet. */
export function planOpensOn(
  view: SubscriptionView | null | undefined,
  windowDays: number,
  now: Date,
): string | null {
  const ahead = planToStart(view);
  if (ahead === null) return null;
  const opensOn = bookingOpensOn(planBackOn(view) ?? ahead.startsOn, windowDays);
  return opensOn > boliviaCivilDate(now) ? opensOn : null;
}

/** «Por empezar»: paid, and its first day is still ahead (owner, 2026-12-23). */
export const planToStartLabel = "Por empezar";

/**
 * The day her Plan starts when the class falls before it, so it books nothing
 * there; also the next one's, for a class between the two (V02-05).
 */
export function planStartsAfter(
  view: SubscriptionView | null | undefined,
  classStartsAt: string,
): string | null {
  const plan = planToStart(view);
  return plan !== null && boliviaCivilDate(new Date(classStartsAt)) < plan.startsOn
    ? plan.startsOn
    : (planEndOf(view, classStartsAt)?.nextStartsOn ?? null);
}

/**
 * The count a class detail gives beside her name: none without a Plan
 * (audit E3, E36), where «0 clases disponibles» would read as a used-up Plan.
 */
export function classesLeftLabel(
  subscription: SubscriptionView["subscription"] | null | undefined,
): string | undefined {
  if (subscription === null || subscription === undefined) return undefined;
  const left = bookableClasses(subscription);
  return `${left} ${left === 1 ? "clase disponible" : "clases disponibles"}`;
}
