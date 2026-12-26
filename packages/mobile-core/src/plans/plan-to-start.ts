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
