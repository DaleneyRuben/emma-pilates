import { formatListDate } from "@pilates/api-contracts";

/**
 * Cambiar clase's list title and empty state (E7, CP-B-64): they name the
 * booking's own day, «hoy» or «sáb 28 nov» (round 2, C06k), never «hoy» for
 * another.
 */
export function otherClassesCopy(
  bookingDay: string,
  today: string,
): { empty: string; title: string } {
  if (bookingDay === today)
    return { empty: "No hay otras clases hoy", title: "Otras clases de hoy" };
  const day = formatListDate(bookingDay);
  return { empty: `No hay otras clases el ${day}`, title: `Otras clases del ${day}` };
}

/** The current booking's line, «Daniela Ortiz · 50 min»: its time is in the title (C06). */
export function currentBookingDetail(booking: {
  endsAt: string;
  startsAt: string;
  trainerName: string;
}): string {
  const minutes = Math.round((Date.parse(booking.endsAt) - Date.parse(booking.startsAt)) / 60_000);
  return `${booking.trainerName} · ${minutes} min`;
}
