import { addCivilDays, dayChipLabel } from "@pilates/mobile-core";

/**
 * Reprogramar's list title and empty state (E7, CP-B-64): they name the
 * booking's own day — «hoy», «mañana» or «lun 30» — never «hoy» for another.
 */
export function otherClassesCopy(
  bookingDay: string,
  today: string,
): { empty: string; title: string } {
  if (bookingDay === today)
    return { empty: "No hay otras clases hoy", title: "Otras clases de hoy" };
  if (bookingDay === addCivilDays(today, 1)) {
    return { empty: "No hay otras clases mañana", title: "Otras clases de mañana" };
  }
  const label = dayChipLabel(bookingDay);
  const day = `${label.weekday} ${label.day}`;
  return { empty: `No hay otras clases el ${day}`, title: `Otras clases del ${day}` };
}
