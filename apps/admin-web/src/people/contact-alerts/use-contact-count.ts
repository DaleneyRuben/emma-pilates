import { useQuery } from "@tanstack/react-query";
import { firstClassQueryOptions } from "../first-class/first-class-queries";
import { unfinishedPurchasesQueryOptions } from "../unfinished-purchases/unfinished-purchase-queries";
import { contactAlertListQueryOptions } from "./contact-alert-queries";

/**
 * The three lists of «Para contactar»: the follow-up, the unfinished
 * purchases and the first class.
 */
export function useContactLists() {
  return [
    useQuery(contactAlertListQueryOptions()),
    useQuery(unfinishedPurchasesQueryOptions()),
    useQuery(firstClassQueryOptions()),
  ];
}

export const contactCountOf = (
  lists: readonly { data?: { totalItems: number } }[],
): number => lists.reduce((sum, { data }) => sum + (data?.totalItems ?? 0), 0);

/** Everybody on «Para contactar». A list that cannot be read counts nobody. */
export const useContactCount = (): number => contactCountOf(useContactLists());
