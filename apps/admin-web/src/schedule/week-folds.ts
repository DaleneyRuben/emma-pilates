import type { AdministratorSessionAvailabilityDto } from "@pilates/api-contracts";
import { sessionSpan } from "./week-slots";

type Session = AdministratorSessionAvailabilityDto;

/** RW-horario: a folded stretch is one 44 px strip, at the usual letter. */
export const foldHeight = 44;

// RW-horario-vacia: a week with no class at all keeps the morning and the
// evening open and folds only the middle of the day.
const emptyWeekFold = { from: 11, to: 18 };

/** A stretch of the week's time axis: open hours, or a fold of empty ones. */
export type Segment = { kind: "hours" | "fold"; from: number; to: number };

// Follow-up 311, owner's decision 4: an hour with no class on any day of the
// week (a cancelled one still counts: its line stays in place) is empty, and
// two or more empty hours in a row fold. One empty hour alone stays open.
export function weekSegments(
  hours: readonly number[],
  sessions: readonly Session[],
  folded: boolean,
): Segment[] {
  const spans = sessions.map(sessionSpan);
  const busy = (hour: number) =>
    (sessions.length === 0 &&
      (hour < emptyWeekFold.from || hour >= emptyWeekFold.to)) ||
    spans.some(({ start, end }) => start < (hour + 1) * 60 && end > hour * 60);
  const segments: Segment[] = [];
  let index = 0;
  while (index < hours.length) {
    const from = hours[index] as number;
    const empty = !busy(from);
    let next = index + 1;
    while (next < hours.length && !busy(hours[next] as number) === empty)
      next += 1;
    const to = (hours[next - 1] as number) + 1;
    const kind = folded && empty && to - from >= 2 ? "fold" : "hours";
    const last = segments.at(-1);
    if (kind === "hours" && last?.kind === "hours") last.to = to;
    else segments.push({ kind, from, to });
    index = next;
  }
  return segments;
}

/** Whether the week has anything to fold. */
export const hasFolds = (
  hours: readonly number[],
  sessions: readonly Session[],
) => weekSegments(hours, sessions, true).some((s) => s.kind === "fold");

/**
 * The time axis over the segments: a fold is one short strip. `top` places a minute of an open hour.
 */
export function weekAxis(
  segments: readonly Segment[],
  hourHeight: number,
  strip = foldHeight,
) {
  const starts: number[] = [];
  let height = 0;
  for (const segment of segments) {
    starts.push(height);
    height +=
      segment.kind === "fold"
        ? strip
        : (segment.to - segment.from) * hourHeight;
  }
  const top = (minutes: number) => {
    const at = segments.findIndex(
      (segment) =>
        segment.kind === "hours" &&
        minutes >= segment.from * 60 &&
        minutes <= segment.to * 60,
    );
    const segment = segments[at];
    if (segment === undefined) return 0;
    return (
      (starts[at] as number) + ((minutes - segment.from * 60) / 60) * hourHeight
    );
  };
  const openHours = segments.flatMap((segment) =>
    segment.kind === "fold"
      ? []
      : Array.from(
          { length: segment.to - segment.from },
          (_, offset) => segment.from + offset,
        ),
  );
  return { height, top, starts, openHours };
}
