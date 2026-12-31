import {
  closeUnfinishedPurchase,
  getListUnfinishedPurchasesQueryKey,
  listUnfinishedPurchases,
  markUnfinishedPurchaseContacted,
  undoUnfinishedPurchaseContacted,
  type UnfinishedPurchaseListDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../../api/fetcher";
import {
  contactListsInterval,
  refreshContactLists,
} from "../contact-alerts/contact-lists";

export const unfinishedPurchasesQueryOptions = () =>
  queryOptions({
    queryKey: getListUnfinishedPurchasesQueryKey(),
    queryFn: async ({ signal }) =>
      (await listUnfinishedPurchases({ signal }, adminFetch))
        .data as UnfinishedPurchaseListDto,
    // Purchases close and receipts arrive while the list is on screen.
    refetchInterval: contactListsInterval,
  });

const useOnPurchase = (
  work: (purchaseIntentId: string) => Promise<unknown>,
) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: work,
    // Refused or not, the list may have changed under her.
    onSettled: () => refreshContactLists(queryClient),
  });
};

export const useCloseUnfinishedPurchase = () =>
  useOnPurchase((id) => closeUnfinishedPurchase(id, undefined, adminFetch));

export const useMarkPurchaseContacted = () =>
  useOnPurchase((id) =>
    markUnfinishedPurchaseContacted(id, undefined, adminFetch),
  );

/** «Deshacer»: she comes back to the list. */
export const useUndoPurchaseContacted = () =>
  useOnPurchase((id) =>
    undoUnfinishedPurchaseContacted(id, undefined, adminFetch),
  );
