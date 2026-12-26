import {
  getGetCurrentClientHomeQueryKey,
  getGetCurrentClientProfileQueryKey,
  getGetCurrentClientReferralsQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getGetCurrentPaymentQueryKey,
  getGetCurrentPurchaseIntentQueryKey,
  getGetStudioRulesQueryKey,
  getListEvaluationsQueryKey,
  getListPlansQueryKey,
  getListPromotionsQueryKey,
  getListUpcomingBookingsQueryKey,
  type getCurrentClientProfileResponse,
  type getCurrentClientSubscriptionResponse,
} from "@pilates/api-contracts";
import {
  failedToConnect,
  useConnectionLost,
  useIsOnline,
  useOwnOfflineNotice,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useIsFocused } from "@react-navigation/native";
import type { UseQueryResult } from "@tanstack/react-query";
import { useEffect, useRef } from "react";

import { useRetryCachedHome } from "./retry-cached-home";

/** The server answered badly and nothing was read before; out of reach is «Sin conexión». */
export const serverFailed = (query: { data: unknown; error: unknown; isError: boolean }) =>
  query.isError && query.data === undefined && !failedToConnect(query.error);

/**
 * How Inicio stays current: every query it reads refetches on focus and on
 * pull, the profile and Plan again when the connection returns, and the last
 * answer stays on screen, with its own offline notice, when a refetch fails.
 */
export function useHomeRefresh(
  profile: UseQueryResult<getCurrentClientProfileResponse, unknown>,
  subscription: UseQueryResult<getCurrentClientSubscriptionResponse, unknown>,
) {
  const online = useIsOnline();
  const queryKeys = [
    getGetCurrentClientProfileQueryKey(),
    getGetCurrentClientSubscriptionQueryKey(),
    // Follow-up 332: the plan card's subtitle.
    getGetCurrentClientHomeQueryKey(),
    getGetCurrentPaymentQueryKey(),
    getGetCurrentPurchaseIntentQueryKey(),
    getListEvaluationsQueryKey({ scope: "upcoming" }),
    getGetCurrentClientReferralsQueryKey(),
    getListPromotionsQueryKey(),
    getListPlansQueryKey(),
    getListUpcomingBookingsQueryKey(),
    // «Muy pronto» goes once the studio has its opening date.
    getGetStudioRulesQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);

  const refetchHome = () => {
    void Promise.all([profile.refetch(), subscription.refetch()]);
  };
  const refetchHomeRef = useRef(refetchHome);
  // A mount while already online is not a connection returning, so the first
  // observed state only records itself. A later change from offline refetches.
  const wasOffline = useRef(online ? false : null);
  useEffect(() => {
    refetchHomeRef.current = refetchHome;
    if (online && wasOffline.current === true) refetchHomeRef.current();
    wasOffline.current = !online;
  });

  // A network failure keeps the last successful answer (TanStack leaves it in
  // `data`) and reports the error. Inicio renders that answer instead of the
  // failure (FIX-011); the app's one offline banner says so (FIX-090).
  const loadedProfile = profile.data?.status === 200 ? profile.data : undefined;
  const loadedSubscription = subscription.data?.status === 200 ? subscription.data : undefined;
  const showingCachedHome =
    (profile.isError || subscription.isError) &&
    loadedProfile !== undefined &&
    loadedSubscription !== undefined;
  useRetryCachedHome(showingCachedHome, queryKeys);
  // C02i3: Inicio says it under the greeting, so the top banner steps aside;
  // only when the connection is really lost (a 502 page is not «Sin conexión»).
  const connectionLost = useConnectionLost();
  const offlineNotice = showingCachedHome && connectionLost;
  const focused = useIsFocused();
  useOwnOfflineNotice(focused && offlineNotice);

  return { loadedProfile, loadedSubscription, offlineNotice, refetchHome, refreshControl };
}
