import { pausedBookingLine } from "../subscription/pause-copy";

// MOB-070: a business rejection is named by its stable problem code, never by
// the human-readable detail. The weekly cap (BKM-007) answers
// weekly_cap_reached; a Booking before the Start Date (BKM-006) answers
// booking_before_start_date.
const bookingRejections: Record<string, string> = {
  booking_cancellation_window:
    "Ya no se puede cancelar: falta menos que la ventana de cancelación.",
  reschedule_outside_window: "Solo puedes reprogramar dentro de la ventana de cancelación.",
  reschedule_target_ineligible: "Esa clase no está disponible para reprogramar.",
  session_full: "La clase ya no tiene lugares.",
  weekly_cap_reached: "Ya usaste tus clases de esta semana.",
  booking_before_start_date:
    "Tu plan todavía no empieza: podrás reservar desde su fecha de inicio.",
  booking_during_freeze: "Tu plan está congelado en esa fecha.",
  // Follow-up 331 (C6): an observed payment holds the Plan.
  subscription_paused: pausedBookingLine,
  booking_window_exceeded: "Esa clase todavía no abre para reservar.",
  guest_pass_last_place: "Un pase de invitada no puede tomar el último lugar.",
  guest_pass_already_used: "Tu pase de invitada ya se usó.",
  // Session detail (04) raises these. Reprogramar raises booking_overlap too
  // and used to show its generic line for it.
  booking_overlap: "Ya tienes una reserva a esa hora.",
  active_booking_exists: "Ya tienes una reserva en esta clase.",
  active_waitlist_entry_exists: "Ya estás en la lista de espera.",
  no_eligible_subscription: "No te quedan clases en tu plan.",
  session_has_capacity: "La clase tiene lugares libres: puedes reservar directamente.",
};

export function bookingRejectionMessage(code: string | undefined): string | null {
  return code === undefined ? null : (bookingRejections[code] ?? null);
}

export function problemCode(body: unknown): string | undefined {
  if (typeof body !== "object" || body === null) return undefined;
  const code = (body as { code?: unknown }).code;
  return typeof code === "string" ? code : undefined;
}
