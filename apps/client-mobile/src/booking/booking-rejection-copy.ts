import { bookingNoticeLine } from "@pilates/mobile-core";

import { placeFreedLine } from "./footer-notice";
import { pausedBookingLine } from "../subscription/pause-copy";

/** C04k7; also V02-08, when the waitlist place she leaves is already hers. */
export const placeIsHersLine = "Ya tienes una reserva en esta clase.";

// MOB-070: a business rejection is named by its stable problem code, never by
// the human-readable detail. A Booking before the Start Date (BKM-006) answers
// booking_before_start_date; a cancellation once the class started answers
// session_already_started (ADR-0016: a late one is allowed and deducts it).
const bookingRejections: Record<string, string> = {
  session_already_started: "La clase ya empezó: ya no se puede cancelar.",
  reschedule_outside_window: "Solo puedes cambiar la clase dentro de la ventana de cancelación.",
  reschedule_target_ineligible: "Esa clase no está disponible para el cambio.",
  // OBS19: the booking was cancelled meanwhile.
  booking_not_reschedulable: "Esta reserva ya no está activa.",
  session_full: "La clase ya no tiene lugares.",
  // C04k3: the short refusal when the server names no date.
  booking_before_start_date: "Tu plan todavía no empieza.",
  booking_during_freeze: "Tu plan está en pausa ese día.",
  // Follow-up 331 (C6): an observed payment holds the Plan.
  subscription_paused: pausedBookingLine,
  // Booking ADR-0022: the studio has not opened booking.
  booking_not_open: bookingNoticeLine,
  booking_window_exceeded: "Esa clase todavía no abre para reservar.",
  guest_pass_last_place: "Una clase de invitada no puede tomar el último lugar.",
  guest_pass_already_used: "Ya usaste tu clase de invitada.",
  // Session detail (04) raises these. Cambiar clase raises booking_overlap too
  // and used to show its generic line for it.
  booking_overlap: "Ya tienes una reserva a esa hora.",
  active_booking_exists: placeIsHersLine,
  active_waitlist_entry_exists: "Ya estás en la lista de espera.",
  no_eligible_subscription: "No te quedan clases en tu plan.",
  // V02-06: it closes with the Cancellation Window.
  waitlist_closed: "La lista de espera ya está cerrada.",
  // C04b3: a place freed up before she joined the waitlist.
  session_has_capacity: placeFreedLine,
};

export function bookingRejectionMessage(code: string | undefined): string | null {
  return code === undefined ? null : (bookingRejections[code] ?? null);
}

/**
 * V02-17: the server finds no Booking left to cancel, as when an earlier try
 * got through and its answer was lost. What she asked for is already so.
 */
export function alreadyCancelled(code: string | undefined): boolean {
  return code === "booking_access_denied" || code === "booking_not_cancellable";
}

export function problemCode(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const code = (body as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}
