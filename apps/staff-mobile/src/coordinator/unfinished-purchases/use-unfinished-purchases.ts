import {
  getListUnfinishedPurchasesQueryKey,
  useListUnfinishedPurchases,
} from "@pilates/api-contracts";

import { useStaffFetcher } from "../../staff-fetcher";

export const unfinishedPurchasesQueryKey = getListUnfinishedPurchasesQueryKey;

/** «Compras sin terminar»; `items` is null until it is read. */
export function useUnfinishedPurchases() {
  const fetcher = useStaffFetcher();
  const query = useListUnfinishedPurchases({ fetcher, query: { refetchOnMount: "always" } });
  return { items: query.data?.status === 200 ? query.data.data.items : null, query };
}
