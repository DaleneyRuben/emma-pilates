import type { ClientSubscriptionDto, PlanDto } from "@pilates/api-contracts";

import { formatBolivianos } from "./plan-format";

export type DurationKey = 30 | 60 | 90;

export type DurationTab = { key: DurationKey; label: string; plans: PlanDto[] };

const durationLabels: readonly (readonly [DurationKey, string])[] = [
  [30, "Mensual"],
  [60, "Bimestral"],
  [90, "Trimestral"],
];

/**
 * Follow-up 332 (C08c): the Plan of one class is the «Clase suelta» anchored
 * above the tabs; every other Plan goes under the tab of its duration. A tab
 * with no Plan is left out.
 */
export function planCatalog(plans: readonly PlanDto[]): {
  single: PlanDto | null;
  tabs: DurationTab[];
} {
  const single = plans.find((plan) => plan.classAllowance === 1) ?? null;
  const rest = plans.filter((plan) => plan !== single);
  const tabs = durationLabels
    .map(([key, label]) => ({
      key,
      label,
      plans: rest.filter((plan) => plan.durationDays === key),
    }))
    .filter((tab) => tab.plans.length > 0);
  return { single, tabs };
}

/**
 * C08c opens on Mensual for a new client; C08c2 opens a renewal on the
 * duration of her Plan. Without a tab for it, the first tab.
 */
export function initialDurationTab(
  tabs: readonly DurationTab[],
  renewal: Pick<PlanDto, "durationDays"> | null,
): DurationKey | null {
  const own = tabs.find((tab) => tab.key === renewal?.durationDays);
  return (own ?? tabs[0])?.key ?? null;
}

/**
 * «Desde Bs …»: the cheapest package she can buy, at the price the list gives
 * her (the launch price while she has it). The single class is no package.
 */
export function packagesFromPrice(plans: readonly PlanDto[]): number | null {
  const prices = plans.filter((plan) => plan.classAllowance > 1).map((plan) => plan.priceCentavos);
  return prices.length === 0 ? null : Math.min(...prices);
}

/** «Bs 62 por clase»: the price over the classes, in whole bolivianos. */
export function pricePerClass(plan: Pick<PlanDto, "classAllowance" | "priceCentavos">): string {
  const centavos = Math.round(plan.priceCentavos / plan.classAllowance / 100) * 100;
  return `${formatBolivianos(centavos)} por clase`;
}

/**
 * Round 2 (C08, C08c2): the card's title is its classes, «24 clases»; the
 * duration tab above it already says «Trimestral».
 */
export function planCardTitle(plan: Pick<PlanDto, "classAllowance">): string {
  return plan.classAllowance === 1 ? "1 clase" : `${plan.classAllowance} clases`;
}

/**
 * Round 2 (C08c2): the card's one line is the recommendation, «Recomendado:
 * 3 por semana» (booking ADR-0016: advice), or nothing; the tab says the days.
 */
export function planCardTerms(
  plan: Pick<PlanDto, "durationDays" | "recommendedWeeklyClasses">,
): string | null {
  const weekly = plan.recommendedWeeklyClasses;
  return weekly == null ? null : `Recomendado: ${weekly} por semana`;
}

/** C12u's «Recomendado» value, «4 clases por semana», or null without one. */
export function planRecommendation(
  plan: Pick<PlanDto, "recommendedWeeklyClasses"> | undefined,
): string | null {
  const weekly = plan?.recommendedWeeklyClasses;
  if (weekly == null) return null;
  return weekly === 1 ? "1 clase por semana" : `${weekly} clases por semana`;
}

/**
 * The Plan of her current Subscription, or of the last one once it expired,
 * while it is still sold. The summary names it by its snapshot, so the match
 * is by name (FIX-082). A Guest Pass is no Plan.
 */
export function currentPlan(
  view: ClientSubscriptionDto | null,
  plans: readonly PlanDto[],
): PlanDto | null {
  const summary = view?.subscription;
  if (view === null || view.status === "none" || summary == null) return null;
  if (summary.guestPass !== undefined) return null;
  return plans.find((plan) => plan.name === summary.planName) ?? null;
}
