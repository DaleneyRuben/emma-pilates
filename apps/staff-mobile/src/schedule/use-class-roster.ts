import {
  getGetAdministratorSessionRosterQueryKey,
  getGetSessionQueryKey,
  getListSessionAvailabilityQueryKey,
  useGetAdministratorSessionRoster,
  useGetSession,
  type getAdministratorSessionRosterResponse,
} from "@pilates/api-contracts";
import { useRefetchOnFocus } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";

import { createAssistantApi } from "../assistant/assistant-api";
import { useBookForClient } from "../assistant/use-book-for-client";
import { useStaffFetcher } from "../staff-fetcher";

/** H12a: the undo notice after «Llegó», naming who arrived. */
export type ArrivalNotice = { bookingId: string; name: string };

export const arrivalFailed = "No pudimos marcar la llegada.";
export const undoArrivalFailed = "No pudimos quitar la llegada.";

/**
 * A class and who comes (E-H12/H13): the session, its roster with
 * `arrivedAt`, and the Assistant's «Llegó» with its undo. A mark shows at
 * once and goes back as it was when the server refuses it. While one is being
 * saved another tap on it does nothing, so a double tap leaves her marked.
 */
export function useClassRoster(sessionId: string) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const send = useBookForClient(api);
  const session = useGetSession(sessionId, { fetcher, query: { refetchOnMount: "always" } });
  const roster = useGetAdministratorSessionRoster(sessionId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const rosterKey = getGetAdministratorSessionRosterQueryKey(sessionId);
  useRefetchOnFocus([rosterKey, getGetSessionQueryKey(sessionId)]);
  const [notice, setNotice] = useState<ArrivalNotice | null>(null);
  const [failure, setFailure] = useState<string | null>(null);
  const saving = useRef(new Set<string>());

  const oneAtATime = async (bookingId: string, save: () => Promise<void>) => {
    if (saving.current.has(bookingId)) return;
    saving.current.add(bookingId);
    setFailure(null);
    await save();
    saving.current.delete(bookingId);
  };

  const setArrived = (bookingId: string, arrivedAt: string | null) =>
    queryClient.setQueryData<getAdministratorSessionRosterResponse>(rosterKey, (current) =>
      current === undefined || current.status !== 200
        ? current
        : {
            ...current,
            data: {
              ...current.data,
              bookings: current.data.bookings.map((booking) =>
                booking.bookingId === bookingId ? { ...booking, arrivedAt } : booking,
              ),
            },
          },
    );

  const markArrived = (bookingId: string, name: string) =>
    oneAtATime(bookingId, async () => {
      setArrived(bookingId, new Date().toISOString());
      try {
        const arrival = await api.recordArrival(bookingId);
        setArrived(bookingId, arrival.arrivedAt ?? new Date().toISOString());
        setNotice({ bookingId, name });
      } catch {
        setArrived(bookingId, null);
        setFailure(arrivalFailed);
      }
    });

  const undoArrival = (bookingId: string, arrivedAt: string | null) =>
    oneAtATime(bookingId, async () => {
      setNotice(null);
      setArrived(bookingId, null);
      try {
        await api.undoArrival(bookingId);
      } catch {
        setArrived(bookingId, arrivedAt);
        setFailure(undoArrivalFailed);
      }
    });

  /** After a booking or a waitlist entry: the roster, the class and Horario's counts. */
  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: rosterKey }),
      queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(sessionId) }),
      queryClient.invalidateQueries({ queryKey: getListSessionAvailabilityQueryKey() }),
    ]);

  return {
    dismissNotice: () => setNotice(null),
    failure,
    markArrived,
    notice,
    refresh,
    roster,
    send,
    session,
    undoArrival,
  };
}
