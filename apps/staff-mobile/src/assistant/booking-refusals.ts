/**
 * Why the server would not book a class for a Client, in the Assistant's words
 * (redesign round 2, E-R boards: «Ya tiene esta clase reservada.»).
 */
const refusals: Record<string, string> = {
  booking_overlap: "La clienta ya tiene una reserva a esa hora.",
  active_booking_exists: "Ya tiene esta clase reservada.",
  active_waitlist_entry_exists: "Ya está en la lista de espera.",
  no_eligible_subscription: "La clienta no tiene clases disponibles en su plan.",
  booking_access_denied: "Solo puedes reservar en tus sucursales.",
  // Booking ADR-0022: the studio has not opened booking.
  booking_not_open: "Todavía no puede reservar.",
  booking_window_exceeded: "Esa clase todavía no abre para reservar.",
};

/** The refusal for a known error code; undefined for any other. */
export function bookingRefusal(code: string | null): string | undefined {
  return code === null ? undefined : refusals[code];
}
