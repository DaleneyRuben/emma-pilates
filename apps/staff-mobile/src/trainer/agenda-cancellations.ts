import type { SessionCancellationSummaryDto } from "@pilates/api-contracts";

import { countLabel } from "../ui/session-time";

// FIX-042 (decisiones §20.24): the cause a cancelled class shows on S02.
const causes: Record<SessionCancellationSummaryDto["cause"], string> = {
  minimum_not_met: "Cancelada · mínimo no alcanzado",
  studio: "Cancelada por el estudio",
  schedule_paused: "Serie en pausa",
};

export const causeLabel = (cause: SessionCancellationSummaryDto["cause"]): string => causes[cause];

/**
 * «Hoy · 3 clases», or «Hoy · sin clases» when none runs: S02 and, since
 * FIX-052, the Staff Horario. Owner, 2026-11-28: the cancelled ones are only
 * counted on their folded line («1 cancelada por mínimo · Ver»), so the
 * heading never reads as if the classes it counts were cancelled.
 */
export function agendaHeading(
  dayName: string,
  sessions: readonly { cancellation?: SessionCancellationSummaryDto | null }[],
): string {
  const running = sessions.filter((session) => (session.cancellation ?? null) === null).length;
  return `${dayName} · ${running === 0 ? "sin clases" : countLabel(running, "clase", "clases")}`;
}

const causeTails: Record<SessionCancellationSummaryDto["cause"], string> = {
  minimum_not_met: "por mínimo",
  schedule_paused: "en pausa",
  studio: "por el estudio",
};

/**
 * The tail of the folded line, «por mínimo» in «2 canceladas por mínimo»
 * (FIX-083, FIX-089); empty when the causes differ, so it reads «3 canceladas».
 */
export function cancelledReason(
  sessions: readonly { cancellation?: SessionCancellationSummaryDto | null }[],
): string {
  const causes = new Set(sessions.map((session) => session.cancellation?.cause));
  const [only] = [...causes];
  return causes.size === 1 && only !== undefined ? causeTails[only] : "";
}
