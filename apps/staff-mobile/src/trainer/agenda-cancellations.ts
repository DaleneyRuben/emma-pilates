import type { SessionCancellationSummaryDto } from "@pilates/api-contracts";

// FIX-042 (decisiones §20.24): the cause a cancelled class shows on S02.
const causes: Record<SessionCancellationSummaryDto["cause"], string> = {
  minimum_not_met: "Cancelada · mínimo no alcanzado",
  studio: "Cancelada por el estudio",
  schedule_paused: "Serie en pausa",
};

export const causeLabel = (cause: SessionCancellationSummaryDto["cause"]): string => causes[cause];

/**
 * The day's title over its classes: «Hoy», «Lunes» (redesign round 2, E-I01:
 * no count), or «Hoy · sin clases» when none runs, so a day of only cancelled
 * classes still says so (E-I02).
 */
export function agendaHeading(
  dayName: string,
  sessions: readonly { cancellation?: SessionCancellationSummaryDto | null }[],
): string {
  const runs = sessions.some((session) => (session.cancellation ?? null) === null);
  return runs ? dayName : `${dayName} · sin clases`;
}

/**
 * The classes the trainer's agenda shows (design principles §5): one
 * cancelled for too few bookings is unpaid, so it leaves her list, her
 * folded line and her counts altogether.
 */
export function trainerAgendaSessions<
  T extends { cancellation?: SessionCancellationSummaryDto | null },
>(sessions: readonly T[]): T[] {
  return sessions.filter((session) => session.cancellation?.cause !== "minimum_not_met");
}

const causeTails: Record<SessionCancellationSummaryDto["cause"], string> = {
  minimum_not_met: "por pocas reservas",
  schedule_paused: "en pausa",
  studio: "por el estudio",
};

/**
 * The tail of the folded line, «por pocas reservas» in «1 cancelada por pocas
 * reservas» (E-H01b; FIX-083, FIX-089); empty when the causes differ, so it
 * reads «3 canceladas».
 */
export function cancelledReason(
  sessions: readonly { cancellation?: SessionCancellationSummaryDto | null }[],
): string {
  const causes = new Set(sessions.map((session) => session.cancellation?.cause));
  const [only] = [...causes];
  return causes.size === 1 && only !== undefined ? causeTails[only] : "";
}
