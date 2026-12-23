import { getListContactAlertsQueryKey, useListContactAlerts } from "@pilates/api-contracts";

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

/** Everyone in Para contactar: the follow-up, the unfinished purchases and the first class. */
export function useContactCount(): number {
  const fetcher = useStaffFetcher();
  const alerts = useListContactAlerts({ fetcher });
  const purchases = useUnfinishedPurchases();
  const firstClass = useFirstClass();
  return (
    (alerts.data?.status === 200 ? alerts.data.data.totalItems : 0) +
    (purchases.items?.length ?? 0) +
    (firstClass.items?.length ?? 0)
  );
}
