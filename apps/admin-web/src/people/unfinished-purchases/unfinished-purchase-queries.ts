import {
  closeUnfinishedPurchase,
  getListUnfinishedPurchasesQueryKey,
  listUnfinishedPurchases,
  markUnfinishedPurchaseContacted,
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
    // Purchases close and receipts arrive while the list is on screen.
    refetchInterval: 60_000,
  });

const useOnPurchase = (
  work: (purchaseIntentId: string) => Promise<unknown>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: work,
    // Refused or not, the list may have changed under her.
    onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: getListUnfinishedPurchasesQueryKey(),
      }),
  });
};

export const useCloseUnfinishedPurchase = () =>
  useOnPurchase((id) => closeUnfinishedPurchase(id, undefined, adminFetch));

export const useMarkPurchaseContacted = () =>
  useOnPurchase((id) =>
    markUnfinishedPurchaseContacted(id, undefined, adminFetch),
  );
