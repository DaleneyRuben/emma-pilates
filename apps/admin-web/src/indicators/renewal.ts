import type { MonthKpisDto } from "@pilates/api-contracts";

// How many people had a Plan end that month; an older API does not say it.
type WithRenewalBase = MonthKpisDto & { renewalBase?: number };

/** No Plan ended, so there was nothing to renew (R12, W6). */
export const noPlanEnded = (kpis: WithRenewalBase): boolean =>
  kpis.renewalBase === 0;

/** «50 %», or «—» when no Plan ended. */
export const renewalFigure = (kpis: WithRenewalBase): string =>
  noPlanEnded(kpis) ? "—" : `${kpis.renewalPercent} %`;
