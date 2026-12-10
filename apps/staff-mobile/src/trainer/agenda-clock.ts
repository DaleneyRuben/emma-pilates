import { type QueryKey, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";

import { agendaDayQuery } from "./agenda-schedule-query";

// The server flags a class from its end (BG-4); a little later absorbs clock skew.
const margin = 5_000;
// setTimeout runs a longer delay at once; a far class waits for a later render.
const longestDelay = 2_147_483_647;

/**
 * Tester observation (2026-12-10): Mi agenda follows the clock. When one of
 * today's classes starts or ends while the screen is open, it re-renders (the
 * next-class hero moves on) and refetches its queries, so a class that just
 * ended turns into «Falta tomar asistencia» with no pull or relaunch.
 */
export function useAgendaClock(
  today: string,
  fetcher: typeof globalThis.fetch,
  queryKeys: readonly QueryKey[],
): void {
  const queryClient = useQueryClient();
  const day = useQuery(agendaDayQuery(today, fetcher));
  const [tick, setTick] = useState(0);
  const latestKeys = useRef(queryKeys);

  useEffect(() => {
    latestKeys.current = queryKeys;
  }, [queryKeys]);

  const sessions = day.data?.status === 200 ? day.data.data : [];
  const moments = sessions
    .filter((session) => (session.cancellation ?? null) === null)
    .flatMap((session) => [session.startsAt, session.endsAt])
    .join(",");

  useEffect(() => {
    const now = Date.now();
    const next = moments
      .split(",")
      .filter(Boolean)
      .map((moment) => new Date(moment).getTime())
      .filter((time) => time > now - margin)
      .sort((a, b) => a - b)[0];
    if (next === undefined) return undefined;
    const timer = setTimeout(
      () => {
        setTick((count) => count + 1);
        latestKeys.current.forEach((queryKey) => {
          void queryClient.invalidateQueries({ queryKey });
        });
      },
      Math.min(Math.max(next + margin - now, 0), longestDelay),
    );
    return () => clearTimeout(timer);
  }, [moments, queryClient, tick]);
}
