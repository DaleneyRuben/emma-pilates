import type { ClientSubscriptionDto, UpcomingBookingDto } from "@pilates/api-contracts";

type BookingsRead = {
  data: { data: readonly UpcomingBookingDto[]; status: number } | undefined;
  fetchStatus: string;
  isError: boolean;
};

/** Her pass names a class that has not started, booked or cancelled too late: only her bookings say which. */
export function guestClassAhead(view: Pick<ClientSubscriptionDto, "subscription">, now: Date) {
  const startsAt = view.subscription?.guestPass?.usedClassStartsAt ?? null;
  return startsAt !== null && new Date(startsAt) > now;
}

/**
 * What Inicio and Mi plan know of a guest's free class. «booked» is never said
 * as used (2026-12-24). A class cancelled too late keeps its time in the pass
 * until then, so the bookings decide: without them it is «loading», or
 * «unread» when they failed or, with no connection, were never saved.
 */
export function guestClassState(
  view: Pick<ClientSubscriptionDto, "subscription">,
  bookings: BookingsRead,
  now: Date,
): "booked" | "loading" | "settled" | "unread" {
  if (!guestClassAhead(view, now)) return "settled";
  if (bookings.data === undefined)
    return bookings.isError || bookings.fetchStatus === "paused" ? "unread" : "loading";
  // A refusal (4xx) arrives as an answer.
  if (bookings.data.status !== 200) return "unread";
  const startsAt = new Date(view.subscription!.guestPass!.usedClassStartsAt!).getTime();
  return bookings.data.data.some(
    (item) => item.kind === "booking" && new Date(item.startsAt).getTime() === startsAt,
  )
    ? "booked"
    : "settled";
}
