import { formatStartTime } from "@pilates/mobile-core";

import { classDayWord } from "./next-class-hero";

/** When the free cancellation ends: the class's start minus the studio's window. */
export function freeCancellationEnd(startsAt: string, windowMinutes: number): Date {
  return new Date(new Date(startsAt).getTime() - windowMinutes * 60_000);
}

/**
 * Kit C05's line on the next booking: «Cancelas gratis hasta lun 30 · 06:30»,
 * or «hasta mañana · 10:30» as the card's eyebrow says it (audit CD-14, C05j).
 */
export function freeCancellationLine(
  startsAt: string,
  windowMinutes: number,
  today: string,
): string {
  const end = freeCancellationEnd(startsAt, windowMinutes).toISOString();
  return `Cancelas gratis hasta ${classDayWord(end, today)} · ${formatStartTime(end)}`;
}
