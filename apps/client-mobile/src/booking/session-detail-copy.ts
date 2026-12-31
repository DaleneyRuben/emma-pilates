import { formatCivilDate } from "../home/home-format";
import { bookingRejectionMessage } from "./booking-rejection-copy";

/** She may book days before it, so it names the day, never when booking opens. */
export const planStartsLine = (startsOn: string): string =>
  `Tu plan empieza el ${formatCivilDate(startsOn)}.`;

/** V02-05: her Plan has classes left and ends before the class. */
export const planEndsLine = (endsOn: string): string =>
  `Tu plan termina el ${formatCivilDate(endsOn)}.`;

/** V02-16: why the server no longer takes anyone into the class. */
export const classStartedLine = "Esta clase ya empezó.";
export const classCancelledLine = "Esta clase se canceló.";

/** Why a Booking or a waitlist entry was refused, from the API's problem body. */
export function problemMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const code = (body as { code?: unknown }).code;
  const detail = (body as { detail?: unknown }).detail;
  if (code === "booking_during_freeze" && typeof detail === "string") {
    const date = /until (\d{4}-\d{2}-\d{2})$/.exec(detail)?.[1];
    if (date !== undefined) return `Tu plan está en pausa hasta el ${formatCivilDate(date)}.`;
  }
  if (code === "booking_before_start_date" && typeof detail === "string") {
    const date = /: (\d{4}-\d{2}-\d{2})$/.exec(detail)?.[1];
    if (date !== undefined) return planStartsLine(date);
  }
  if (code === "no_eligible_subscription" && typeof detail === "string") {
    const date = /ends on (\d{4}-\d{2}-\d{2})$/.exec(detail)?.[1];
    if (date !== undefined) return planEndsLine(date);
  }
  return typeof code === "string" ? bookingRejectionMessage(code) : null;
}

/**
 * C04t, OQ-5 (a): the one line under «Reservar esta clase» is for the class
 * that leaves the covering Subscription at zero; any other count stays off
 * the screen (C04, round 2).
 */
export function usesLine(
  covering: { remainingClassAllowance: number; extraClasses?: number } | null,
): string | null {
  const classes = (covering?.remainingClassAllowance ?? 0) + (covering?.extraClasses ?? 0);
  return classes === 1 ? "Usarás tu última clase." : null;
}
