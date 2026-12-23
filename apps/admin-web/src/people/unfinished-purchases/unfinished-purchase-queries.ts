import {
  closeUnfinishedPurchase,
  getListUnfinishedPurchasesQueryKey,
  listUnfinishedPurchases,
  type UnfinishedPurchaseListDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";

export const unfinishedPurchasesQueryOptions = () =>
  queryOptions({
    queryKey: getListUnfinishedPurchasesQueryKey(),
    queryFn: async ({ signal }) =>
      (await listUnfinishedPurchases({ signal }, adminFetch))
        .data as UnfinishedPurchaseListDto,
  });

export function useCloseUnfinishedPurchase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (purchaseIntentId: string) =>
      closeUnfinishedPurchase(purchaseIntentId, undefined, adminFetch),
    // Refused or not, the list may have changed under her.
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: getListUnfinishedPurchasesQueryKey(),
      }),
  });
}
