import {
  getListAssistantClientBookingsQueryKey,
  type AssistantClientBookingDto,
  type listAssistantClientBookingsResponse,
} from "@pilates/api-contracts";
import type { QueryClient } from "@tanstack/react-query";

import { AssistantApiError } from "./assistant-api";

/** The server found nothing left to cancel or to leave. */
const nothingLeft = new Set<string | null>([
  "booking_access_denied",
  "booking_not_cancellable",
  "waitlist_entry_not_active",
]);

/**
 * V02-17: whether what failed to be cancelled or left is gone all the same, as
 * when an earlier try got through and its answer was lost. Ask it after the
 * Client's Bookings were read again: while they still list the class (or could
 * not be read) it did fail.
 */
export function alreadyGone(
  queryClient: QueryClient,
  clientId: string,
  item: AssistantClientBookingDto,
  error: unknown,
): boolean {
  const refused = error instanceof AssistantApiError && error.status < 500;
  if (refused && !nothingLeft.has(error.code)) return false;
  const listed = queryClient.getQueryData<listAssistantClientBookingsResponse>(
    getListAssistantClientBookingsQueryKey(clientId),
  );
  return listed?.status === 200 && !listed.data.some((one) => one.sessionId === item.sessionId);
}
