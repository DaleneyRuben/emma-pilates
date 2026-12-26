import {
  getCurrentPurchaseIntent,
  getGetCurrentPurchaseIntentQueryKey,
  type PurchaseIntentDto,
  type StudioRulesDto,
  useGetCurrentPurchaseIntent,
} from "@pilates/api-contracts";
import { noOpeningDate } from "@pilates/mobile-core";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";

import { forgetReceipt } from "./kept-receipt";

/** The clock of this phone may run ahead: ask again now and then. */
const askAgainMilliseconds = 60_000;

/** A purchase just made is known at once, though it cannot be read again yet. */
export async function rememberOpenPurchase(
  queryClient: QueryClient,
  created: { data: PurchaseIntentDto; headers: Headers },
): Promise<void> {
  const queryKey = getGetCurrentPurchaseIntentQueryKey();
  await queryClient.cancelQueries({ queryKey });
  queryClient.setQueryData(queryKey, { ...created, status: 200 });
}

/** Without an opening date a purchase can no longer be sent (owner, 2026-12-26). */
export function sendablePurchase(
  purchase: PurchaseIntentDto | null,
  rules: StudioRulesDto | undefined,
): PurchaseIntentDto | null {
  return noOpeningDate(rules) ? null : purchase;
}

/**
 * The purchase she started and has not sent her receipt for (booking
 * ADR-0020). The API decides when it is over: at its deadline the app asks
 * again, whatever the phone's clock says.
 */
export function useOpenPurchase(fetcher: typeof globalThis.fetch) {
  const queryClient = useQueryClient();
  const query = useGetCurrentPurchaseIntent({
    fetcher,
    query: {
      queryFn: async ({ signal }) => {
        const answer = await getCurrentPurchaseIntent({ signal }, fetcher);
        const status: number = answer.status;
        // Only a 404 says that she has none; a failing server says nothing,
        // so the purchase she had stays.
        if (status !== 200 && status !== 404) throw new Error("purchase_unread");
        return answer;
      },
      refetchOnMount: "always",
      // Inicio waits for this answer.
      retry: 1,
    },
  });
  const purchase = query.data?.status === 200 ? query.data.data : null;
  const over = query.data !== undefined && purchase === null;
  const readAt = query.dataUpdatedAt;
  const expiresAt = purchase?.expiresAt;

  useEffect(() => {
    if (expiresAt === undefined) return undefined;
    const remaining = new Date(expiresAt).getTime() - Date.now();
    const timer = setTimeout(
      () => {
        void queryClient.invalidateQueries({ queryKey: getGetCurrentPurchaseIntentQueryKey() });
      },
      remaining > 0 ? remaining + 1_000 : askAgainMilliseconds,
    );
    return () => clearTimeout(timer);
  }, [expiresAt, queryClient, readAt]);

  // The photo chosen for a purchase goes with it.
  useEffect(() => {
    if (over) void forgetReceipt();
  }, [over]);

  return { over, purchase, query };
}
