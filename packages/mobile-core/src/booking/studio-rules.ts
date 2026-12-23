import { useGetStudioRules, type StudioRulesDto } from "@pilates/api-contracts";

import { boliviaCivilDate } from "../time/session-format";

// The Cancellation Window as the apps write it: «2 h 30», «3 h», «45 min».
export function formatCancellationWindow(minutes: number): string {
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

// BKM-004 (ADR-0101): the studio's client-facing rules come from the API, so
// a change on the admin web reaches installed apps without a build. Unknown
// (undefined) while loading or when the request fails; screens then leave the
// rule out rather than guess it.
export function useStudioRules(fetcher: typeof globalThis.fetch): StudioRulesDto | undefined {
  const rules = useGetStudioRules({
    fetcher,
    query: {
      // Booking may open at any moment, so a closed one is asked again each time.
      staleTime: (query) =>
        query.state.data?.status === 200 && query.state.data.data.bookingOpen === false
          ? 0
          : 60_000,
    },
  });
  return rules.data?.status === 200 ? rules.data.data : undefined;
}

// FIX-026: how many days a booking screen offers. The Studio Rule's booking
// window counts today, as the backend enforces it; the backend's default
// until the rules are read.
const defaultBookingWindowDays = 7;

export function bookingWindowDays(rules: StudioRulesDto | undefined): number {
  return rules?.bookingWindowDays ?? defaultBookingWindowDays;
}

// FIX-031 (follow-up 234): seven chips share a strip's width. A window of up
// to seven days fills it; a wider one keeps today and five days and leaves
// the rest to S13's «Otra».
const stripChips = 7;

export function bookingStrip(dates: readonly string[]): {
  strip: string[];
  later: string[];
} {
  if (dates.length <= stripChips) return { strip: [...dates], later: [] };
  return { strip: dates.slice(0, stripChips - 1), later: dates.slice(stripChips - 1) };
}

/** Said wherever booking would be, until the studio opens it (owner, 2026-12-23). */
export const bookingNoticeLine = "Te avisaremos cuando puedas reservar.";

/**
 * Before booking opens (booking ADR-0022) no class is listed and nobody can
 * book: the opening day then, or null once it is open, by itself on that day
 * even if the rules were read before it. A server that does not say it has it
 * open.
 */
export function bookingClosedUntil(rules: StudioRulesDto | undefined): string | null {
  const opening = rules?.bookingOpen === false ? (rules.openingDate ?? null) : null;
  return opening !== null && opening > boliviaCivilDate(new Date()) ? opening : null;
}
