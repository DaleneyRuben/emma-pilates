import {
  getListEquipmentIssuesQueryKey,
  listEquipmentIssues,
  type EquipmentIssuePageDto,
} from "@pilates/api-contracts";
import { ApiReadError } from "@pilates/mobile-core";
import { useQueries, useQuery } from "@tanstack/react-query";

import { useStaffFetcher } from "../staff-fetcher";
import { useCashBranches } from "../ui/branch-chips";

/** Every Branch's open faults: the total, each Branch's count, and where to open them. */
export type OpenFaults = {
  count: number;
  perBranch: ReadonlyMap<string, number>;
  /** The Branch with the most open faults, ties to the oldest fault; null with none. */
  busiestBranchId: string | null;
};

/**
 * The same page E-H06 lists (newest first, so the last item is the oldest
 * fault), shared through the query cache.
 */
export const openFaultsParams = (branchId: string) => ({
  branchId,
  status: "open" as const,
  page: 1,
  pageSize: 100,
});

/** One Branch's open or resolved faults (E-H06, E-H09). */
export function useFaultPage(branchId: string | null, status: "open" | "resolved") {
  const fetcher = useStaffFetcher();
  const params = { ...openFaultsParams(branchId ?? ""), status };
  return useQuery({
    queryKey: getListEquipmentIssuesQueryKey(params),
    enabled: branchId !== null,
    queryFn: async ({ signal }) => {
      const response = await listEquipmentIssues(params, { signal }, fetcher);
      if (response.status !== 200) throw new Error("equipment_issues_failed");
      return response.data as EquipmentIssuePageDto;
    },
  });
}

const oldestOf = (page: EquipmentIssuePageDto) =>
  page.items.reduce<string | null>(
    (oldest, issue) => (oldest === null || issue.reportedAt < oldest ? issue.reportedAt : oldest),
    null,
  );

/** Item 11: the Branch with the most open faults; a tie goes to the oldest fault. */
export function busiestBranch(
  pages: readonly { branchId: string; page: EquipmentIssuePageDto }[],
): string | null {
  let best: { branchId: string; count: number; oldest: string } | null = null;
  for (const { branchId, page } of pages) {
    const oldest = oldestOf(page);
    if (page.totalItems === 0 || oldest === null) continue;
    if (
      best === null ||
      page.totalItems > best.count ||
      (page.totalItems === best.count && oldest < best.oldest)
    ) {
      best = { branchId, count: page.totalItems, oldest };
    }
  }
  return best?.branchId ?? null;
}

/**
 * E-H03, E-D01: the open faults of every Branch she handles, from one page
 * per Branch (no new endpoint). Undefined until all have answered.
 */
export function useOpenFaults(): OpenFaults | undefined {
  return useOpenFaultsRead().faults;
}

/** The same, telling a failed read from one still on its way. */
export function useOpenFaultsRead(): { faults: OpenFaults | undefined; failed: boolean } {
  const fetcher = useStaffFetcher();
  const { isError, options } = useCashBranches();
  const pages = useQueries({
    queries: options.map((branch) => {
      const params = openFaultsParams(branch.id);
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
  if (options.length === 0 || pages.some((page) => page.data === undefined)) {
    const failed = isError || pages.some((page) => page.data === undefined && page.isError);
    return { faults: undefined, failed };
  }
  const loaded = options.map((branch, index) => ({
    branchId: branch.id,
    page: pages[index]?.data as EquipmentIssuePageDto,
  }));
  return {
    faults: {
      count: loaded.reduce((sum, { page }) => sum + page.totalItems, 0),
      perBranch: new Map(loaded.map(({ branchId, page }) => [branchId, page.totalItems])),
      busiestBranchId: busiestBranch(loaded),
    },
    // A saved count the server just refused to confirm is said, as in `readFailed`.
    failed: pages.some((page) => page.error instanceof ApiReadError),
  };
}

/** The total alone, for the entry rows. */
export function useOpenFaultCount(): number | undefined {
  return useOpenFaults()?.count;
}
