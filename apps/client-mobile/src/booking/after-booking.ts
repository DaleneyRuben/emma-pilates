import {
  getCurrentClientHome,
  getCurrentClientSubscription,
  getGetCurrentClientHomeQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getListUpcomingBookingsQueryKey,
  listUpcomingBookings,
} from "@pilates/api-contracts";
import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** Her class is booked already: a slow connection may not hold her longer than this. */
const longestWaitMilliseconds = 1_500;

/** The answer, or null when the read fails or takes too long. */
const answered = <Answer extends { status: number }>(read: Promise<Answer>) => {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), longestWaitMilliseconds);
  });
  const good = read.then((answer) => (answer.status === 200 ? answer : null)).catch(() => null);
  return Promise.race([good, late]).finally(() => clearTimeout(timer));
};

/**
 * What Mis reservas opens with after a Booking: her classes, her Plan's count
 * and whether this is her first class. They are read apart from the cache, so
 * the class detail she is leaving stays as it was (owner, 2026-12-26: it
 * changed under her finger for a moment); `show` hands them over. What is late
 * or failed Mis reservas reads by itself, and she gets the usual notice, never
 * a sheet that comes after it.
 */
export async function readAfterBooking(
  queryClient: QueryClient,
  fetcher: typeof globalThis.fetch,
  bookingId: string,
): Promise<{ firstClass: boolean; show: () => void }> {
  const [plan, upcoming, home] = await Promise.all([
    answered(getCurrentClientSubscription(undefined, fetcher)),
    answered(listUpcomingBookings(undefined, fetcher)),
    answered(getCurrentClientHome(undefined, fetcher)),
  ]);
  const answers: [QueryKey, unknown][] = [
    [getListUpcomingBookingsQueryKey(), upcoming],
    [getGetCurrentClientSubscriptionQueryKey(), plan],
    [getGetCurrentClientHomeQueryKey(), home],
  ];
  return {
    // Her earliest class is her «first» until it happens, so a second booking
    // for an earlier day would be welcomed again: only her one booking is.
    firstClass:
      home?.status === 200 &&
      home.data.firstClass?.bookingId === bookingId &&
      (upcoming?.status !== 200 || upcoming.data.length === 1),
    show: () => {
      for (const [queryKey, answer] of answers) {
        if (answer === null) void queryClient.invalidateQueries({ queryKey });
        else queryClient.setQueryData(queryKey, answer);
      }
    },
  };
}
