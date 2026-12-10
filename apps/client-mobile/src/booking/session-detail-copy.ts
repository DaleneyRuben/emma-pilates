import { formatCivilDate } from "../home/home-format";
import { bookingRejectionMessage } from "./booking-rejection-copy";

/** Why a Booking or a waitlist entry was refused, from the API's problem body. */
export function problemMessage(body: unknown): string | null {
  if (typeof body !== "object" || body === null) return null;
  const code = (body as { code?: unknown }).code;
  const detail = (body as { detail?: unknown }).detail;
  if (code === "booking_during_freeze" && typeof detail === "string") {
    const date = /until (\d{4}-\d{2}-\d{2})$/.exec(detail)?.[1];
    if (date !== undefined) return `Tu plan está congelado hasta el ${formatCivilDate(date)}.`;
  }
  if (code === "booking_before_start_date" && typeof detail === "string") {
    const date = /: (\d{4}-\d{2}-\d{2})$/.exec(detail)?.[1];
    if (date !== undefined) return `Podrás reservar a partir del ${formatCivilDate(date)}.`;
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
