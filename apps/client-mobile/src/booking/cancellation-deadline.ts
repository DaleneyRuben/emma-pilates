import { formatStartTime } from "@pilates/mobile-core";

import { classDayWord } from "./next-class-hero";

/** Until when a cancellation returns the class: the class's start minus the studio's window. */
export function planReturnEnd(startsAt: string, windowMinutes: number): Date {
  return new Date(new Date(startsAt).getTime() - windowMinutes * 60_000);
}

/**
 * Kit C05's line on the next booking, worded as M12 (ADR-0016) says it:
 * «Cancela y vuelve a tu plan hasta lun 30 · 06:30», or «hasta mañana · 10:30»
 * as the card's eyebrow says it (audit CD-14, C05j).
 */
export function planReturnLine(startsAt: string, windowMinutes: number, today: string): string {
  const end = planReturnEnd(startsAt, windowMinutes).toISOString();
  return `Cancela y vuelve a tu plan hasta ${classDayWord(end, today)} · ${formatStartTime(end)}`;
}
