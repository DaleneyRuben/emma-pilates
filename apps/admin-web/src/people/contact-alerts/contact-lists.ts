import {
  getListContactAlertsQueryKey,
  getListFirstClassQueryKey,
  getListPlansEndingQueryKey,
  getListUnfinishedPurchasesQueryKey,
} from "@pilates/api-contracts";
import type { QueryClient } from "@tanstack/react-query";

/**
 * The lists of «Para contactar» are read together: each person is in one of
 * them, so what takes her off one may bring her to another.
 */
export const contactListsInterval = 60_000;

export const refreshContactLists = (queryClient: QueryClient): Promise<void> =>
  Promise.all(
    [
      getListContactAlertsQueryKey(),
      getListUnfinishedPurchasesQueryKey(),
      getListFirstClassQueryKey(),
      getListPlansEndingQueryKey(),
    ].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
  ).then(() => undefined);
