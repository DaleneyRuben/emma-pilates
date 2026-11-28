import {
  getGetTodayCashCloseQueryKey,
  getTodayCashClose,
  type CashTodayDto,
} from "@pilates/api-contracts";
import { useQueries } from "@tanstack/react-query";

import { useStaffFetcher } from "../../staff-fetcher";
import { useCashBranches } from "../../ui/branch-chips";

/**
 * E-D01's «Caja de hoy»: the cash every Branch expects today, and whether one
 * is still open. Undefined until every Branch has answered.
 */
export function useCashToday(): { expectedCentavos: number; open: boolean } | undefined {
  const fetcher = useStaffFetcher();
  const { options } = useCashBranches();
  const days = useQueries({
    queries: options.map((branch) => ({
      queryKey: getGetTodayCashCloseQueryKey({ branchId: branch.id }),
      queryFn: async ({ signal }: { signal: AbortSignal }) =>
        getTodayCashClose({ branchId: branch.id }, { signal }, fetcher),
    })),
  });
  const loaded = days.map((day) =>
    day.data?.status === 200 ? (day.data.data as CashTodayDto) : null,
  );
  if (options.length === 0 || loaded.some((day) => day === null)) return undefined;
  const all = loaded as CashTodayDto[];
  return {
    expectedCentavos: all.reduce((sum, day) => sum + day.expectedCentavos, 0),
    open: all.some((day) => day.close === null),
  };
}
