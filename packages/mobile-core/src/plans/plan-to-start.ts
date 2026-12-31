import { addCivilDays } from "./start-date-options";

type Term = { startsOn: string; guestPass?: unknown };
type StandingView<Plan extends Term> = {
  startsLater?: boolean;
  subscription?: Plan | null;
};

/** The paid Plan she has when nothing is in force yet (owner, 2026-12-23): never a free class. */
export function planToStart<Plan extends Term>(
  view: StandingView<Plan> | null | undefined,
): Plan | null {
  const plan = view?.startsLater === true ? view.subscription : null;
  return plan == null || plan.guestPass != null ? null : plan;
}

/** The first day she can book in a Plan: its first class enters the booking window, which counts today. */
export function bookingOpensOn(startsOn: string, windowDays: number): string {
  return addCivilDays(startsOn, 1 - windowDays);
}

type EndingPlan = Term & {
  endsOn: string;
  remainingClassAllowance: number;
  extraClasses?: number;
};

/** The class falls after her Plan's last day; `nextStartsOn` when the one she already paid starts later still. */
export type PlanEnd = { endsOn: string; nextStartsOn: string | null };

/**
 * Audit V02-05: with classes left, a Plan that ends before the class is why she
 * cannot book it, never «no te quedan clases». Null when a next Plan covers the
 * day, and for a Plan read before it ended.
 */
export function planEndBefore<Plan extends EndingPlan>(
  view:
    | { subscription?: Plan | null; nextSubscription?: { startsOn: string } | null }
    | null
    | undefined,
  classDay: string,
  today: string,
): PlanEnd | null {
  const plan = view?.subscription;
  if (plan == null || plan.guestPass != null || plan.endsOn < today || classDay <= plan.endsOn)
    return null;
  if (plan.remainingClassAllowance + (plan.extraClasses ?? 0) === 0) return null;
  const next = view?.nextSubscription?.startsOn ?? null;
  if (next !== null && classDay >= next) return null;
  return { endsOn: plan.endsOn, nextStartsOn: next };
}
