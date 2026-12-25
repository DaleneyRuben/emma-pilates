import type { ClientSubscriptionDto, StudioRulesDto } from "@pilates/api-contracts";
import { bookingWindowDays, upcomingCivilDates } from "@pilates/mobile-core";

import { pausedDays, pauseOn } from "../booking/paused-days";

/**
 * The first day she can book from Inicio (follow-up 361, 19A): today, or the
 * day she is back once the booking window reaches it. Null while her pauses
 * cover the whole window, when «Reservar una clase» would lead nowhere.
 */
export function firstBookingDay(
  view: Pick<ClientSubscriptionDto, "freeze" | "otherPauses" | "subscription">,
  rules: StudioRulesDto | undefined,
  today: string,
): string | null {
  const pauses = pausedDays(view, today);
  const days = upcomingCivilDates(today, bookingWindowDays(rules));
  return days.find((day) => pauseOn(day, pauses) === null) ?? null;
}
