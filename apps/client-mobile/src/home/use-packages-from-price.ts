import { useListPlans, type ClientSubscriptionDto } from "@pilates/api-contracts";

import { useClientFetcher } from "../client-fetcher";
import { packagesFromPrice } from "../plans/plan-catalog";

export const planInForce = (view: ClientSubscriptionDto | undefined) =>
  view?.status === "active" || view?.status === "expiring_soon";

/**
 * Inicio's «Desde Bs …» without a Plan. It is her own price, so it comes from
 * the list of Plans and not from the studio rules, the same for everyone.
 * Null until it is read, and when no package is sold.
 */
export function usePackagesFromPrice(view: ClientSubscriptionDto | undefined): number | null {
  const plans = useListPlans({
    fetcher: useClientFetcher(),
    query: { enabled: view !== undefined && !planInForce(view), refetchOnMount: "always" },
  });
  return plans.data?.status === 200 ? packagesFromPrice(plans.data.data) : null;
}
