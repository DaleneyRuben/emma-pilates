import {
  cancelBooking,
  cancelBookingLate,
  createBooking,
  getAdministratorSessionRoster,
  getGetAdministratorSessionRosterQueryKey,
  getGetStudioRulesQueryKey,
  getListAdminClientsQueryKey,
  joinSessionWaitlist,
  listAdminClients,
  type AdminClientPageDto,
  type AdministratorSessionRosterDto,
  type ListAdminClientsParams,
} from "@pilates/api-contracts";
import {
  keepPreviousData,
  queryOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { adminFetch } from "../api/fetcher";
import { isWindowRefusal } from "./booking-problems";
import { isBranchSessionsKey } from "./schedule-queries";

// WEB-039: who booked a Session and who waits for it.
export const sessionRosterQueryOptions = (sessionId: string) =>
  queryOptions({
    queryKey: getGetAdministratorSessionRosterQueryKey(sessionId),
    queryFn: async ({ signal }) =>
      (await getAdministratorSessionRoster(sessionId, { signal }, adminFetch))
        .data as AdministratorSessionRosterDto,
  });

/** Searching starts at two characters, so one letter never lists everyone. */
export const minimumClientQuery = 2;

// The Clientas list's own read, narrowed by name, email, or phone.
export const clientSearchQueryOptions = (q: string) => {
  const params: ListAdminClientsParams = { q, page: 1, pageSize: 8 };
  return queryOptions({
    queryKey: getListAdminClientsQueryKey(params),
    queryFn: async ({ signal }) =>
      (await listAdminClients(params, { signal }, adminFetch))
        .data as AdminClientPageDto,
    enabled: q.length >= minimumClientQuery,
    placeholderData: keepPreviousData,
  });
};

export type BookClient = { clientId: string; waitlist: boolean };

/**
 * Books the Client into the Session, or puts her on its Waitlist when no
 * seat is left (ADR-0108). Each attempt carries a fresh idempotency key;
 * success refetches the roster and the Branch's weeks (their counts).
 */
export function useBookClient(sessionId: string, branchId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ clientId, waitlist }: BookClient) => {
      const send = waitlist ? joinSessionWaitlist : createBooking;
      await send(
        sessionId,
        { clientId },
        { headers: { "idempotency-key": crypto.randomUUID() } },
        adminFetch,
      );
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: getGetAdministratorSessionRosterQueryKey(sessionId),
        }),
        queryClient.invalidateQueries({
          predicate: isBranchSessionsKey(branchId),
        }),
      ]),
  });
}

/**
 * W1 (Editar clase A): «Quitar» cancels a Client's booking on her behalf,
 * as the assistant's app does; the backend returns the class to her Plan
 * and promotes the Waitlist. `late` accepts that the class is spent, inside
 * the Cancellation Window. Success refetches the roster and the weeks; a
 * refusal over the window, the rules that say how long it is.
 */
export function useRemoveBooking(sessionId: string, branchId: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({
      bookingId,
      late,
    }: {
      bookingId: string;
      late: boolean;
    }) => {
      const send = late ? cancelBookingLate : cancelBooking;
      await send(bookingId, undefined, adminFetch);
    },
    onError: async (error) => {
      if (!isWindowRefusal(error)) return;
      await queryClient.invalidateQueries({
        queryKey: getGetStudioRulesQueryKey(),
      });
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({
          queryKey: getGetAdministratorSessionRosterQueryKey(sessionId),
        }),
        queryClient.invalidateQueries({
          predicate: isBranchSessionsKey(branchId),
        }),
      ]),
  });
}
