import { useQuery } from "@tanstack/react-query";
import { firstClassQueryOptions } from "../first-class/first-class-queries";
import { unfinishedPurchasesQueryOptions } from "../unfinished-purchases/unfinished-purchase-queries";
import { contactAlertListQueryOptions } from "./contact-alert-queries";

/**
 * Everybody on «Para contactar»: the follow-up, the unfinished purchases and
 * the first class. A list that cannot be read counts nobody.
 */
export function useContactCount(): number {
  const lists = [
    useQuery(contactAlertListQueryOptions()),
    useQuery(unfinishedPurchasesQueryOptions()),
    useQuery(firstClassQueryOptions()),
  ];
  return lists.reduce((sum, { data }) => sum + (data?.totalItems ?? 0), 0);
}
