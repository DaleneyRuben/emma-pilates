import {
  getGetCurrentStaffEarningsQueryKey,
  getListCurrentStaffEarningMonthsQueryKey,
  getListCurrentStaffPayStatementsQueryKey,
  useGetCurrentStaffEarnings,
  useListCurrentStaffEarningMonths,
  useListCurrentStaffPayStatements,
} from "@pilates/api-contracts";
import { usePullToRefresh, useRefetchOnFocus } from "@pilates/mobile-core";

import { readFailed } from "../../query-reads";
import { useStaffFetcher } from "../../staff-fetcher";
import { paidEvaluations } from "../pay-history-entries";
import { evaluationPrices } from "./earnings-text";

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
  // Only the Nutritionist's month needs each Evaluation's price.
  const statements = useListCurrentStaffPayStatements({
    fetcher,
    query: {
      enabled: earnings.data?.status === 200 && earnings.data.data.evaluations !== null,
      refetchOnMount: "always",
    },
  });
  const queryKeys = [
    getGetCurrentStaffEarningsQueryKey({ month }),
    // Read again with the month, or a new Evaluation would leave the prices short.
    getListCurrentStaffPayStatementsQueryKey(),
    ...(withEarlier ? [getListCurrentStaffEarningMonthsQueryKey()] : []),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const loaded = earnings.data?.status === 200 ? earnings.data.data : null;
  // The earlier months are a section of their own: until they arrive the month
  // still shows, and if they fail the section says so.
  const months = withEarlier && earlier.data?.status === 200 ? earlier.data.data : [];
  const own = statements.data?.status === 200 ? statements.data.data : [];
  const prices = evaluationPrices(own, month);
  // A month paid as a month, before the change, has no Evaluations of their own to open.
  const opensPaid = paidEvaluations(own, { month }).length > 0;
  const retry = () => {
    void earnings.refetch();
    if (withEarlier) void earlier.refetch();
  };
  const monthsFailed = withEarlier && readFailed(earlier);
  return {
    loaded,
    months,
    monthsFailed,
    opensPaid,
    pending: earnings.isPending,
    prices,
    refreshControl,
    retry,
  };
}
