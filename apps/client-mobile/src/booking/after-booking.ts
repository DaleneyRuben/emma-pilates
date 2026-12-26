import {
  getCurrentClientHome,
  getCurrentClientSubscription,
  getGetCurrentClientHomeQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getListUpcomingBookingsQueryKey,
  listUpcomingBookings,
} from "@pilates/api-contracts";
import type { QueryClient, QueryKey } from "@tanstack/react-query";

/** How long the summary may take to say that this is her first class. */
const homeWaitMilliseconds = 1_500;

const answered = <Answer extends { status: number }>(read: Promise<Answer>) =>
  read.then((answer) => (answer.status === 200 ? answer : null)).catch(() => null);

const atMost = <Answer>(read: Promise<Answer | null>, milliseconds: number) => {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<null>((resolve) => {
    timer = setTimeout(() => resolve(null), milliseconds);
  });
  return Promise.race([read, late]).finally(() => clearTimeout(timer));
};

/**
 * What Mis reservas opens with after a Booking: her classes, her Plan's count
 * and whether this is her first class. They are read apart from the cache, so
 * the class detail she is leaving stays as it was (owner, 2026-12-26: it
 * changed under her finger for a moment); `show` hands them over.
 */
export async function readAfterBooking(
  queryClient: QueryClient,
  fetcher: typeof globalThis.fetch,
  bookingId: string,
): Promise<{ firstClass: boolean; show: () => void }> {
  const [plan, upcoming, home] = await Promise.all([
    answered(getCurrentClientSubscription(undefined, fetcher)),
    answered(listUpcomingBookings(undefined, fetcher)),
    // Late or failed, she gets the usual notice, never a sheet that comes after it.
    atMost(answered(getCurrentClientHome(undefined, fetcher)), homeWaitMilliseconds),
  ]);
  const answers: [QueryKey, unknown][] = [
    [getListUpcomingBookingsQueryKey(), upcoming],
    [getGetCurrentClientSubscriptionQueryKey(), plan],
    [getGetCurrentClientHomeQueryKey(), home],
  ];
  return {
    firstClass: home?.status === 200 && home.data.firstClass?.bookingId === bookingId,
    show: () => {
      for (const [queryKey, answer] of answers) {
        if (answer === null) void queryClient.invalidateQueries({ queryKey });
        else queryClient.setQueryData(queryKey, answer);
      }
    },
  };
}
