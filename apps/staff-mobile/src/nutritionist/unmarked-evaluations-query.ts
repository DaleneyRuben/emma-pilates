import {
  getListNutritionistAgendaQueryKey,
  listNutritionistAgenda,
  type NutritionistAgendaEntryDto,
} from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";

import { useStaffFetcher } from "../staff-fetcher";

const pageLimit = 50;
const mostPages = 20;

/**
 * Where the «Sin marcar» read starts. Marking has no time limit (OQ-10 b), but
 * `attended_at` only exists from the BG-5 release: every older evaluation reads
 * as unmarked, so the walk starts at the month attendance marking shipped.
 */
export const attendanceMarkingSince = "2026-12-01";

/** The «Sin marcar» read's key, under the agenda's so every mark refreshes it. */
export const unmarkedEvaluationsKey = [...getListNutritionistAgendaQueryKey(), "unmarked"] as const;

/**
 * Owner round 4 (E-N13): her started evaluations with their marks, walked
 * from `attendanceMarkingSince` up to now. The screen keeps the unmarked ones.
 */
export function useStartedEvaluations() {
  const fetcher = useStaffFetcher();
  return useQuery({
    queryKey: unmarkedEvaluationsKey,
    refetchOnMount: "always",
    queryFn: async (): Promise<NutritionistAgendaEntryDto[]> => {
      const found: NutritionistAgendaEntryDto[] = [];
      const now = Date.now();
      let cursor: string | undefined;
      for (let page = 0; page < mostPages; page++) {
        const response = await listNutritionistAgenda(
          {
            from: attendanceMarkingSince,
            includeEnded: true,
            limit: pageLimit,
            ...(cursor === undefined ? {} : { cursor }),
          },
          undefined,
          fetcher,
        );
        if (response.status !== 200) throw new Error("agenda unavailable");
        const { items, hasMore, nextCursor } = response.data;
        found.push(...items.filter((item) => new Date(item.startsAt).getTime() <= now));
        const last = items[items.length - 1];
        if (!hasMore || nextCursor === null || last === undefined) break;
        if (new Date(last.startsAt).getTime() > now) break;
        cursor = nextCursor;
      }
      return found;
    },
  });
}
