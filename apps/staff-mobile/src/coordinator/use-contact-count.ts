import { getListContactAlertsQueryKey, useListContactAlerts } from "@pilates/api-contracts";

import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { firstClassQueryKey, useFirstClass } from "./first-class/use-first-class";
import {
  unfinishedPurchasesQueryKey,
  useUnfinishedPurchases,
} from "./unfinished-purchases/use-unfinished-purchases";

export const contactCountQueryKeys = () => [
  getListContactAlertsQueryKey(),
  unfinishedPurchasesQueryKey(),
  firstClassQueryKey(),
];

/**
 * Everyone in Para contactar: the follow-up, the unfinished purchases and the
 * first class. Undefined until the three are known: a part is a lower number.
 */
export function useContactCount(): { count: number | undefined; failed: boolean } {
  const fetcher = useStaffFetcher();
  const alerts = useListContactAlerts({ fetcher });
  const purchases = useUnfinishedPurchases();
  const firstClass = useFirstClass();
  const failed = [alerts, purchases.query, firstClass.query].some(readFailed);
  if (alerts.data?.status !== 200 || purchases.items === null || firstClass.items === null) {
    return { count: undefined, failed };
  }
  return {
    count: alerts.data.data.totalItems + purchases.items.length + firstClass.items.length,
    failed: false,
  };
}
