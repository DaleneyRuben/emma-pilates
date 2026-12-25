import type { ClientSubscriptionDto, UpcomingBookingDto } from "@pilates/api-contracts";
import { useState } from "react";

type BookingsRead = {
  data: { data: readonly UpcomingBookingDto[]; status: number } | undefined;
  dataUpdatedAt: number;
  fetchStatus: string;
  isError: boolean;
  isFetched: boolean;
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
 * «unread» when they failed or, with no connection, were never saved. A list
 * without the class may be older than its booking, so it says «settled» only
 * when it could be read since her Plan was (`viewReadAt`).
 */
export function guestClassState(
  view: Pick<ClientSubscriptionDto, "subscription">,
  bookings: BookingsRead,
  now: Date,
  viewReadAt: number,
): "booked" | "loading" | "settled" | "unread" {
  if (!guestClassAhead(view, now)) return "settled";
  const paused = bookings.fetchStatus === "paused";
  // Asking again clears the error, not that it failed before.
  if (bookings.data === undefined) return bookings.isFetched || paused ? "unread" : "loading";
  // A refusal (4xx) arrives as an answer.
  if (bookings.data.status !== 200) return "unread";
  const pass = view.subscription!;
  const startsAt = new Date(pass.guestPass!.usedClassStartsAt!).getTime();
  // Just moved, her Pass's booking may already name another hour.
  const listed = bookings.data.data.some(
    (item) =>
      item.kind === "booking" &&
      (item.subscriptionId === pass.id || new Date(item.startsAt).getTime() === startsAt),
  );
  if (listed) return "booked";
  if (bookings.isError || paused) return "unread";
  const beingRead = bookings.fetchStatus === "fetching" && bookings.dataUpdatedAt <= viewReadAt;
  return beingRead ? "loading" : "settled";
}

/**
 * `guestClassState` on a screen: once it settled a class, reading the bookings
 * again does not turn the page into its loading shape.
 */
export function useGuestClassState(
  view: Pick<ClientSubscriptionDto, "subscription"> | undefined,
  bookings: BookingsRead,
  viewReadAt: number,
): ReturnType<typeof guestClassState> {
  const [settledClass, setSettledClass] = useState<string | null>(null);
  const now = new Date();
  const state = view === undefined ? "settled" : guestClassState(view, bookings, now, viewReadAt);
  const named =
    view !== undefined && guestClassAhead(view, now)
      ? (view.subscription?.guestPass?.usedClassStartsAt ?? null)
      : null;
  const kept = state === "settled" || (named === settledClass && state !== "booked") ? named : null;
  if (kept !== settledClass) setSettledClass(kept);
  return state === "loading" && kept !== null ? "settled" : state;
}

/**
 * Her view with the time of the class she holds. The Pass keeps the first class
 * it was used for, but its booking may be another: just moved, or a second one
 * after a late cancellation.
 */
export function withHeldGuestClass<View extends Pick<ClientSubscriptionDto, "subscription">>(
  view: View,
  bookings: Pick<BookingsRead, "data">,
): View {
  const subscription = view.subscription;
  const named = subscription?.guestPass?.usedClassStartsAt ?? null;
  if (subscription == null || named === null || bookings.data?.status !== 200) return view;
  const held = bookings.data.data.filter(
    (item) => item.kind === "booking" && item.subscriptionId === subscription.id,
  );
  const same = (item: UpcomingBookingDto) =>
    new Date(item.startsAt).getTime() === new Date(named).getTime();
  if (held[0] === undefined || held.some(same)) return view;
  const guestPass = { ...subscription.guestPass!, usedClassStartsAt: held[0].startsAt };
  return { ...view, subscription: { ...subscription, guestPass } };
}
