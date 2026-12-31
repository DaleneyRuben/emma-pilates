import {
  getListUpcomingBookingsQueryKey,
  type listUpcomingBookingsResponse,
  type UpcomingBookingDto,
} from "@pilates/api-contracts";
import type { QueryClient } from "@tanstack/react-query";

/**
 * Test 304 B: a cancel or a leave whose answer never came may have landed. Its
 * failure stands only while her list still has that row: over another class,
 * «inténtalo otra vez» would have her cancel the wrong one.
 */
export type Unanswered = { item: UpcomingBookingDto; message: string };

export const stillListed = (items: readonly UpcomingBookingDto[], item: UpcomingBookingDto) =>
  items.some(
    (one) => one.bookingId === item.bookingId && one.waitlistEntryId === item.waitlistEntryId,
  );

const lastRead = (queryClient: QueryClient) => {
  const listed = queryClient.getQueryData<listUpcomingBookingsResponse>(
    getListUpcomingBookingsQueryKey(),
  );
  return listed?.status === 200 ? listed.data : null;
};

/** Asked after her list was read again: it no longer has the row. */
export function goneFromList(queryClient: QueryClient, item: UpcomingBookingDto): boolean {
  const listed = lastRead(queryClient);
  return listed !== null && !stillListed(listed, item);
}

export const holdsSession = (queryClient: QueryClient, sessionId: string): boolean =>
  lastRead(queryClient)?.some((one) => one.kind === "booking" && one.sessionId === sessionId) ??
  false;
