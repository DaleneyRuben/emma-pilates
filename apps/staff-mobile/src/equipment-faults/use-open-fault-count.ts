import {
  getListEquipmentIssuesQueryKey,
  listEquipmentIssues,
  type EquipmentIssuePageDto,
} from "@pilates/api-contracts";
import { useQueries } from "@tanstack/react-query";

import { useStaffFetcher } from "../staff-fetcher";
import { useCashBranches } from "../ui/branch-chips";

/**
 * E-H03, E-D01: the open faults of every Branch she handles, summed from one
 * small page per Branch (no new endpoint). Undefined until all have answered.
 */
export function useOpenFaultCount(): number | undefined {
  const fetcher = useStaffFetcher();
  const { options } = useCashBranches();
  const counts = useQueries({
    queries: options.map((branch) => {
      const params = { branchId: branch.id, status: "open" as const, page: 1, pageSize: 1 };
      return {
        queryKey: getListEquipmentIssuesQueryKey(params),
        queryFn: async ({ signal }: { signal: AbortSignal }) => {
          const response = await listEquipmentIssues(params, { signal }, fetcher);
          if (response.status !== 200) throw new Error("equipment_issues_failed");
          return response.data as EquipmentIssuePageDto;
        },
      };
    }),
  });
  if (options.length === 0 || counts.some((count) => count.data === undefined)) return undefined;
  return counts.reduce((sum, count) => sum + (count.data?.totalItems ?? 0), 0);
}
