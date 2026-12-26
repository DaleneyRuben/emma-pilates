import { noOpeningDate, useStudioRules } from "@pilates/mobile-core";

import { useClientFetcher } from "../client-fetcher";

/**
 * «Muy pronto» on Inicio, Planes and Mi plan: the studio has no opening date
 * (owner, 2026-12-26), or no Plan it lets Clients see, which the rules tell by
 * having no cheapest price (follow-up 338b). Reservar follows the date alone.
 * Undefined until the rules are read, so nothing flashes before they arrive.
 */
export function useComingSoon(): boolean | undefined {
  const rules = useStudioRules(useClientFetcher());
  if (rules === undefined) return undefined;
  return noOpeningDate(rules) || rules.plansFromPriceCentavos === null;
}
