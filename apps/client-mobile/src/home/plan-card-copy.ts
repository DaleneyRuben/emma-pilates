import { type ClientHomeDto, formatListDate, formatTitleDate } from "@pilates/api-contracts";
import { boliviaCivilDate, bookingNoticeLine } from "@pilates/mobile-core";

import { civilDays } from "./home-format";

/** Follow-up 332 (C02q): the plan's name, or how soon it ends once five days or fewer are left. */
export function planCardTitle(planName: string, endsOn: string, today: string): string {
  const days = civilDays(today, endsOn);
  if (days < 0 || days > 5) return planName;
  if (days === 0) return "Tu plan termina hoy";
  if (days === 1) return "Tu plan termina mañana";
  return `Tu plan termina en ${days} días`;
}

/** «hoy», «mañana», «el jueves» within the coming week, else «el sáb 12 dic». */
function firstClassDay(startsAt: string, today: string): string {
  const day = boliviaCivilDate(new Date(startsAt));
  const days = civilDays(today, day);
  if (days <= 0) return "hoy";
  if (days === 1) return "mañana";
  if (days < 7) return `el ${formatTitleDate(day).split(" ")[0]!.toLowerCase()}`;
  return `el ${formatListDate(day)}`;
}

function classesLeft(left: number): string {
  if (left === 0) return "No te quedan clases";
  return left === 1 ? "Te queda 1 clase" : `Te quedan ${left} clases`;
}

/**
 * Follow-up 332 (C02o, C02o2, C02o3, C02o4): the card's one subtitle, the
 * first matching rule winning. Without the home summary (loading or failed)
 * it says the classes left, which needs nothing more than the Plan; so does a
 * frozen plan (follow-up 334, C02g) and one with none left (idea 13).
 */
export function planCardSubtitle({
  closed = false,
  frozen = false,
  home,
  left,
  ranOut = false,
  today,
}: {
  /** Before the studio opens booking nobody is asked to book. */
  closed?: boolean;
  frozen?: boolean;
  home: ClientHomeDto | undefined;
  left: number;
  /** Idea 13: she can renew today, which the button offers. */
  ranOut?: boolean;
  today: string;
}): string {
  if (frozen || ranOut || home === undefined) return classesLeft(left);
  if (!home.hasBooked) return closed ? bookingNoticeLine : "¡Bienvenida! Reserva tu primera clase";
  if (home.firstClass !== null) {
    return `¡Tu primera clase es ${firstClassDay(home.firstClass.startsAt, today)}! ✨`;
  }
  if (home.attendedThisWeek > 0) {
    return home.attendedThisWeek === 1
      ? "¡Llevas 1 clase esta semana! 💪"
      : `¡Llevas ${home.attendedThisWeek} clases esta semana! 💪`;
  }
  return classesLeft(left);
}
