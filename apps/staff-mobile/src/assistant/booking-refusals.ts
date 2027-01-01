import { formatListDate } from "@pilates/api-contracts";

import { AssistantApiError } from "./assistant-api";

/** V02-06: said in place of the button once the waitlist closed. */
export const waitlistClosedLine = "La lista de espera ya está cerrada.";

/** V02-05: her Plan has classes and ends before the class. */
export const planEndsLine = (endsOn: string): string =>
  `Su plan termina el ${formatListDate(endsOn)}.`;

/**
 * Why the server would not book a class for a Client, in the Assistant's words
 * (redesign round 2, E-R boards: «Ya tiene esta clase reservada.»).
 */
const refusals: Record<string, string> = {
  booking_overlap: "La clienta ya tiene una reserva a esa hora.",
  active_booking_exists: "Ya tiene esta clase reservada.",
  active_waitlist_entry_exists: "Ya está en la lista de espera.",
  no_eligible_subscription: "La clienta no tiene clases disponibles en su plan.",
  // Booking ADR-0015: the transfer did not arrive; her Plan waits for a new receipt.
  subscription_paused: "Falta regularizar su pago.",
  // V02-06: it closes with the Cancellation Window.
  waitlist_closed: waitlistClosedLine,
  booking_access_denied: "Solo puedes reservar en tus sucursales.",
  // Booking ADR-0022: the studio has not opened booking.
  booking_not_open: "Todavía no puede reservar.",
  booking_window_exceeded: "Esa clase todavía no abre para reservar.",
  guest_pass_last_place: "Una clase de invitada no puede tomar el último lugar.",
  guest_pass_already_used: "Ya usó su clase de invitada.",
  reschedule_outside_window: "Solo puedes cambiar la clase dentro de la ventana de cancelación.",
  reschedule_target_ineligible: "Esa clase no está disponible para el cambio.",
};

/** The refusal for a known error code; undefined for any other. */
export function bookingRefusal(code: string | null): string | undefined {
  return code === null ? undefined : refusals[code];
}

/** The refusals that carry the day it stops: what they say, and where the day is. */
const dated: Record<string, { day: RegExp; words: string }> = {
  booking_during_freeze: {
    day: /until (\d{4}-\d{2}-\d{2})$/,
    words: "Su plan está en pausa hasta el",
  },
  booking_before_start_date: { day: /: (\d{4}-\d{2}-\d{2})$/, words: "Su plan empieza el" },
  no_eligible_subscription: { day: /ends on (\d{4}-\d{2}-\d{2})$/, words: "Su plan termina el" },
};

/** The refusal in a failed booking, the dated ones included; undefined when it gives no known reason. */
export function bookingRefusalOf(error: unknown): string | undefined {
  if (!(error instanceof AssistantApiError)) return undefined;
  const { code, detail } = error;
  const reason = code === null ? undefined : dated[code];
  const day = detail === null ? undefined : reason?.day.exec(detail)?.[1];
  return reason !== undefined && day !== undefined
    ? `${reason.words} ${formatListDate(day)}.`
    : bookingRefusal(code);
}
