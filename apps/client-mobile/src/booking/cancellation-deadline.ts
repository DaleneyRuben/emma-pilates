import { boliviaCivilDate, dayChipLabel, formatStartTime } from "@pilates/mobile-core";

/** When the free cancellation ends: the class's start minus the studio's window. */
export function freeCancellationEnd(startsAt: string, windowMinutes: number): Date {
  return new Date(new Date(startsAt).getTime() - windowMinutes * 60_000);
}

/** Kit C05's line on the next booking: «Cancelas gratis hasta lun 30 · 06:30». */
export function freeCancellationLine(startsAt: string, windowMinutes: number): string {
  const end = freeCancellationEnd(startsAt, windowMinutes);
  const label = dayChipLabel(boliviaCivilDate(end));
  return `Cancelas gratis hasta ${label.weekday} ${label.day} · ${formatStartTime(end.toISOString())}`;
}
