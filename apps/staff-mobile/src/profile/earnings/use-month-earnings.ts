import {
  getGetCurrentStaffEarningsQueryKey,
  getListCurrentStaffEarningMonthsQueryKey,
  useGetCurrentStaffEarnings,
  useListCurrentStaffEarningMonths,
} from "@pilates/api-contracts";
import { usePullToRefresh, useRefetchOnFocus } from "@pilates/mobile-core";

import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";

/**
 * «Lo que ganaste por mes»: one month, and on the current month the earlier
 * months under it (E-M10q, an earlier month, lists none).
 */
export function useMonthEarnings(month: string, withEarlier: boolean) {
  const fetcher = useStaffFetcher();
  const earnings = useGetCurrentStaffEarnings(
    { month },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  const earlier = useListCurrentStaffEarningMonths({
    fetcher,
    query: { enabled: withEarlier, refetchOnMount: "always" },
  });
  const queryKeys = [
    getGetCurrentStaffEarningsQueryKey({ month }),
    ...(withEarlier ? [getListCurrentStaffEarningMonthsQueryKey()] : []),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const loaded = earnings.data?.status === 200 ? earnings.data.data : null;
  // The earlier months are a section of their own: until they arrive the month
  // still shows, and if they fail the section says so.
  const months = withEarlier && earlier.data?.status === 200 ? earlier.data.data : [];
  const retry = () => {
    void earnings.refetch();
    if (withEarlier) void earlier.refetch();
  };
  const monthsFailed = withEarlier && readFailed(earlier);
  return { loaded, months, monthsFailed, pending: earnings.isPending, refreshControl, retry };
}
