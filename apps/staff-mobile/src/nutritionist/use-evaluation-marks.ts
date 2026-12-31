import {
  getListNutritionistAgendaQueryKey,
  recordEvaluationAttended,
  recordEvaluationNoShow,
  type NutritionistAgendaEntryDto,
} from "@pilates/api-contracts";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";

import { useStaffFetcher } from "../staff-fetcher";
import type { EvaluationMark } from "./agenda-sections";

/**
 * BG-5 (OQ-10 b): «Asistió» posts `/attended`, «Faltó» `/no-show` (which also
 * switches an «Asistió»). A saved mark shows at once and the agenda reloads.
 */
export function useEvaluationMarks() {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const [marks, setMarks] = useState<Record<string, EvaluationMark>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  // From the tap itself: the other mark may be tapped before this one is drawn.
  const sending = useRef(new Set<string>());
  const [failedId, setFailedId] = useState<string | null>(null);

  const mark = async (entry: NutritionistAgendaEntryDto, outcome: EvaluationMark) => {
    if ((entry.attendance ?? null) === outcome) return true;
    const id = entry.evaluationId;
    if (sending.current.has(id)) return false;
    sending.current.add(id);
    setBusyId(id);
    setFailedId(null);
    const saved = await (
      outcome === "attended"
        ? recordEvaluationAttended(id, undefined, fetcher)
        : recordEvaluationNoShow(id, undefined, fetcher)
    ).then(
      (response) => response.status === 204,
      () => false,
    );
    sending.current.delete(id);
    setBusyId(null);
    if (!saved) {
      setFailedId(id);
      return false;
    }
    setMarks((current) => ({ ...current, [id]: outcome }));
    void queryClient.invalidateQueries({ queryKey: getListNutritionistAgendaQueryKey() });
    return true;
  };

  return { busyId, clearFailure: () => setFailedId(null), failedId, mark, marks };
}
