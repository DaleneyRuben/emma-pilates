import { boliviaToday } from "../lib/bolivia-time";

/** An opening further away than this is asked about before saving it. */
const usualDaysAhead = 90;

const daysUntil = (date: string): number =>
  (Date.parse(date) - Date.parse(boliviaToday())) / 86_400_000;

/** Already past, or so far ahead that the year may be a slip (V04-5). */
export const isUnusualOpening = (date: string): boolean => {
  const days = daysUntil(date);
  return days < 0 || days > usualDaysAhead;
};

export const movesUnknown =
  "No pudimos revisar si algún plan vendido cambia de fecha.";

/** What saving the date does. `plans` is null when it could not be read. */
export const openingConsequence = (
  date: string,
  plans: number | null,
): string => {
  const days = daysUntil(date);
  if (days < 0) {
    return "Esa fecha ya pasó. Al guardar, las clientas pueden reservar desde hoy.";
  }
  const left = `Faltan ${days} días.`;
  if (plans === null) return `${left} ${movesUnknown}`;
  if (plans === 0) return left;
  return plans === 1
    ? `${left} 1 plan pasará a esa fecha, y corregirla después no lo devuelve a su día.`
    : `${left} ${plans} planes pasarán a esa fecha, y corregirla después no los devuelve a su día.`;
};
