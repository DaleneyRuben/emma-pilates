import { getListContactAlertsQueryKey, useListContactAlerts } from "@pilates/api-contracts";

import { useStaffFetcher } from "../staff-fetcher";
import {
  unfinishedPurchasesQueryKey,
  useUnfinishedPurchases,
} from "./unfinished-purchases/use-unfinished-purchases";

export const contactCountQueryKeys = () => [
  getListContactAlertsQueryKey(),
  unfinishedPurchasesQueryKey(),
];

/** Everyone in Para contactar: the follow-up and the unfinished purchases. */
export function useContactCount(): number {
  const fetcher = useStaffFetcher();
  const alerts = useListContactAlerts({ fetcher });
  const purchases = useUnfinishedPurchases();
  return (
    (alerts.data?.status === 200 ? alerts.data.data.totalItems : 0) + (purchases.items?.length ?? 0)
  );
}
