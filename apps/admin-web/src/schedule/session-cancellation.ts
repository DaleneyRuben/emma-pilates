import type {
  AdministratorSessionAvailabilityDto,
  SessionCancellationSummaryDto,
} from "@pilates/api-contracts";
import { boliviaParts, boliviaToday, formatLongDay } from "../lib/bolivia-time";

type Cause = SessionCancellationSummaryDto["cause"];

// FIX-042 (follow-ups 243–245, decisiones §20.24): a cancelled class stays
// in the Horario, muted, saying why. The block is narrow, so it carries a
// short form; the panel and screen readers get the whole cause. FIX-084
// (Horario A): the short form reads as a quiet note, «cancelada · mínimo».
const causes: Record<Cause, { label: string; short: string; narrow: string }> =
  {
    minimum_not_met: {
      label: "Cancelada · mínimo no alcanzado",
      short: "cancelada · mínimo",
      narrow: "mínimo",
    },
    studio: {
      label: "Cancelada por el estudio",
      short: "cancelada · estudio",
      narrow: "estudio",
    },
    schedule_paused: {
      label: "Serie en pausa",
      short: "serie en pausa",
      narrow: "en pausa",
    },
  };

export const cancellationOf = (
  session: AdministratorSessionAvailabilityDto,
): SessionCancellationSummaryDto | null => session.cancellation ?? null;

export const causeLabel = (cause: Cause): string => causes[cause].label;

export const causeShortLabel = (cause: Cause): string => causes[cause].short;

/** 4A: one or two words, where the week has a class open beside it. */
export const causeNarrowLabel = (cause: Cause): string => causes[cause].narrow;

/** The sentence the read-only panel opens with. */
export function cancellationNote(
  cancellation: SessionCancellationSummaryDto,
): string {
  const moment = boliviaParts(cancellation.cancelledAt);
  const when = `el ${formatLongDay(moment.date)} a las ${moment.time}`;
  const booked = cancellation.bookedCount > 0;
  switch (cancellation.cause) {
    case "minimum_not_met":
      return `Se canceló sola ${when}: no llegó al mínimo de reservas.${booked ? " Las clientas que reservaron recuperaron su clase." : ""}`;
    case "studio": {
      const day =
        moment.date === boliviaToday() ? `hoy a las ${moment.time}` : when;
      return `La canceló el estudio ${day}.${booked ? " Las clientas que reservaron recuperaron su clase." : ""}`;
    }
    case "schedule_paused":
      return "Esta clase no se publica: su serie está en pausa.";
  }
}
