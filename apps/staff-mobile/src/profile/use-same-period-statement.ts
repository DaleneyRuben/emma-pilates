import type { PayStatementDto } from "@pilates/api-contracts";
import { boliviaCivilDate } from "@pilates/mobile-core";
import { useState } from "react";

/**
 * The statement `id` names or, once it has left the list, the one of the
 * period it showed, else the running month's. Tester iPad R-2b: saving
 * attendance can recreate the open draft under a new id; the screen follows
 * the period instead of saying «Este pago ya no está». An id never seen
 * (a stale link) still finds nothing.
 */
export function useSamePeriodStatement(
  statements: readonly PayStatementDto[] | undefined,
  id: string | null,
): PayStatementDto | undefined {
  const [seen, setSeen] = useState<{ id: string; periodStart: string } | null>(null);
  const exact = id === null ? undefined : statements?.find((statement) => statement.id === id);
  if (exact !== undefined) {
    if (seen?.id !== exact.id || seen.periodStart !== exact.periodStart) {
      setSeen({ id: exact.id, periodStart: exact.periodStart });
    }
    return exact;
  }
  if (statements === undefined || seen === null || seen.id !== id) return undefined;
  const today = boliviaCivilDate(new Date());
  return (
    statements.find((statement) => statement.periodStart === seen.periodStart) ??
    statements.find((statement) => statement.periodStart <= today && today < statement.periodEnd)
  );
}
