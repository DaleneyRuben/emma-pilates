import { formatListDate } from "@pilates/api-contracts";
import { isApiError } from "../api/problem";

/** V02-06: said in place of the button once the waitlist closed. */
export const waitlistClosedLine = "La lista de espera ya está cerrada.";

// V02-05: her Plan has classes and ends before the class.
const planEnd = /ends on (\d{4}-\d{2}-\d{2})$/;

// WEB-039: why the backend refused to book a Client from Horario, by its
// stable code (the booking commands' problems), naming the Client. Weekly
// limits were removed on 2026-12-05, so no code names them.
const problems: Record<string, (name: string) => string> = {
  session_full: () => "La clase se llenó mientras elegías.",
  session_has_capacity: () => "Ya hay lugar. Resérvala de nuevo.",
  // RW-horario-reservar-confirmar (follow-up 337i).
  no_eligible_subscription: (name) =>
    `${name} no tiene clases disponibles en su plan.`,
  booking_overlap: (name) => `${name} ya tiene otra clase a esa hora.`,
  active_booking_exists: (name) => `${name} ya está reservada en esta clase.`,
  active_waitlist_entry_exists: (name) =>
    `${name} ya está en la lista de espera de esta clase.`,
  booking_window_exceeded: () => "Esta clase todavía no abre para reservas.",
  // Booking ADR-0022: the studio has not opened booking.
  booking_not_open: () => "Las clientas todavía no pueden reservar.",
  booking_during_freeze: (name) => `${name} tiene su plan en pausa ese día.`,
  booking_before_start_date: (name) =>
    `El plan de ${name} empieza después de esta clase.`,
  // Booking ADR-0015: the transfer did not arrive.
  subscription_paused: () => "Falta regularizar su pago.",
  guest_pass_last_place: () =>
    "Una clase de invitada no puede tomar el último lugar.",
  guest_pass_already_used: (name) => `${name} ya usó su clase de invitada.`,
  session_not_found: () =>
    "Esta clase ya no existe. Cierra el panel y actualiza el horario.",
  // V02-06: it closes with the Cancellation Window.
  waitlist_closed: () => waitlistClosedLine,
  booking_access_denied: () =>
    "No tienes permiso para reservar por una clienta.",
};

export type BookingProblem = { refused: boolean; text: string };

// Follow-up 337i (Option A): a known refusal is a reason the Administrator
// cannot fix here; anything else is a failure that a retry may fix.
export function bookingProblem(
  error: unknown,
  clientName: string,
): BookingProblem {
  if (isApiError(error)) {
    const endsOn =
      error.code === "no_eligible_subscription"
        ? planEnd.exec(error.problem.detail ?? "")?.[1]
        : undefined;
    if (endsOn !== undefined) {
      return {
        refused: true,
        text: `El plan de ${clientName} termina el ${formatListDate(endsOn)}.`,
      };
    }
    const known = problems[error.code];
    if (known !== undefined) return { refused: true, text: known(clientName) };
  }
  return { refused: false, text: "No pudimos reservar. Inténtalo de nuevo." };
}

// W1: why the backend refused «Quitar», by its stable code.
const removalProblems: Record<string, string> = {
  booking_access_denied:
    "Esta reserva ya no se puede quitar. Cierra el panel y actualiza el horario.",
};

/** The class would be spent, and the request did not say so. */
export const isWindowRefusal = (error: unknown): boolean =>
  isApiError(error) && error.code === "booking_cancellation_window";

export function removalProblem(error: unknown): string {
  if (isApiError(error)) {
    const known = removalProblems[error.code];
    if (known !== undefined) return known;
  }
  return "No pudimos quitar la reserva. Inténtalo de nuevo.";
}
