import { listNutritionistAgenda, type NutritionistAgendaEntryDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";

import { useStaffFetcher } from "../staff-fetcher";
import { civilDateOf } from "./nutritionist-format";

const pageLimit = 50;
const mostPages = 6;

/**
 * E-N11/N11a: the booked Evaluations on the chosen days, read from her agenda
 * (no preview endpoint, BG-7). The server decides the request's state on its
 * own count; this only words the form. Null until both days are chosen.
 */
export function useBookedEvaluationsIn(startsOn: string | null, endsOn: string | null) {
  const fetcher = useStaffFetcher();
  return useQuery({
    enabled: startsOn !== null && endsOn !== null,
    queryFn: async (): Promise<NutritionistAgendaEntryDto[]> => {
      const found: NutritionistAgendaEntryDto[] = [];
      let cursor: string | undefined;
      for (let page = 0; page < mostPages; page++) {
        const response = await listNutritionistAgenda(
          { from: startsOn, limit: pageLimit, ...(cursor === undefined ? {} : { cursor }) },
          undefined,
          fetcher,
        );
        if (response.status !== 200) throw new Error("agenda unavailable");
        const { items, hasMore, nextCursor } = response.data;
        found.push(...items.filter((item) => civilDateOf(item.startsAt) <= (endsOn ?? "")));
        const last = items[items.length - 1];
        if (!hasMore || nextCursor === null || last === undefined) break;
        if (civilDateOf(last.startsAt) > (endsOn ?? "")) break;
        cursor = nextCursor;
      }
      return found;
    },
    queryKey: ["nutritionist-days-off-preview", startsOn, endsOn],
  });
}
