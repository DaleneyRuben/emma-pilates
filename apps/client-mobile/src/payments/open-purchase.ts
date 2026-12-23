import {
  getGetCurrentPurchaseIntentQueryKey,
  useGetCurrentPurchaseIntent,
} from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { forgetReceipt } from "./kept-receipt";

/**
 * The purchase she started and has not sent her receipt for (booking
 * ADR-0020). The API decides when it is over: at its deadline the app asks
 * again, whatever the phone's clock says.
 */
export function useOpenPurchase(fetcher: typeof globalThis.fetch) {
  const queryClient = useQueryClient();
  const query = useGetCurrentPurchaseIntent({ fetcher, query: { refetchOnMount: "always" } });
  const purchase = query.data?.status === 200 ? query.data.data : null;
  // A 404 is an answer: she has no open purchase.
  const over = query.data !== undefined && purchase === null;
  const expiresAt = purchase?.expiresAt;

  useEffect(() => {
    if (expiresAt === undefined) return undefined;
    const remaining = new Date(expiresAt).getTime() - Date.now();
    if (remaining <= 0) return undefined;
    const timer = setTimeout(() => {
      void queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() });
    }, remaining + 1_000);
    return () => clearTimeout(timer);
  }, [expiresAt, queryClient]);

  // The photo chosen for a purchase goes with it.
  useEffect(() => {
    if (over) void forgetReceipt();
  }, [over]);

  return { over, purchase, query };
}
