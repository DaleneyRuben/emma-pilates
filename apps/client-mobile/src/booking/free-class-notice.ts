import { agendaDayChipLabel, boliviaCivilDate, formatStartTime } from "@pilates/mobile-core";

/**
 * Walkthrough n.º 19 (C05j): booking the Guest Pass class is good news, with its
 * day and time: «Usaste tu pase de invitada. ¡Te esperamos el sáb 28 a las 13:00!»
 * The booking copy never says «gratis» (ADR-0016).
 */
export function usedFreeClass(startsAt: string): string {
  const { weekday, day } = agendaDayChipLabel(boliviaCivilDate(new Date(startsAt)));
  return `Usaste tu pase de invitada. ¡Te esperamos el ${weekday.toLowerCase()} ${day} a las ${formatStartTime(startsAt)}!`;
}
