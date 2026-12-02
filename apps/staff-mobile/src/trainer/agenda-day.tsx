import type { TrainerScheduleSessionDto } from "@pilates/api-contracts";
import { ClassRow, formatTimeRange, placesLabel } from "@pilates/mobile-core";

import { ClassDayCards } from "../ui/class-day-cards";
import { SessionRow } from "../ui/session-row";
import { startTime } from "../ui/session-time";
import { causeLabel, cancelledReason } from "./agenda-cancellations";
import { splitNextClass } from "./next-class";

/**
 * One day of Mi agenda (boards I01–I03): the day's classes other than today's
 * next one (the screen draws that above the week, decision 8) as rows of one
 * white card under the day's title, and the cancelled ones folded at the end. A cancelled class opens nothing: no attendance to take.
 */
export function AgendaDay({
  heading,
  isToday = true,
  now,
  onOpen,
  selectedId,
  sessions,
  split = false,
}: {
  /** The day's label at the top of its card, «Hoy · 3 clases». */
  heading: string;
  /** Another day keeps rows only. */
  isToday?: boolean;
  now: Date;
  onOpen: (sessionId: string) => void;
  /** The class whose list shows beside the day on a tablet. */
  selectedId?: string;
  sessions: readonly TrainerScheduleSessionDto[];
  /** Redesign I01T (decision 7): beside the list, every class is a row, the chosen one marked. */
  split?: boolean;
}) {
  const standing = sessions.filter((session) => (session.cancellation ?? null) === null);
  const cancelled = sessions.filter((session) => (session.cancellation ?? null) !== null);
  const others = split ? standing : splitNextClass(standing, isToday, now).rest;
  // Today's one class is the main card above: no empty list under it.
  if (others.length === 0 && cancelled.length === 0) return null;
  const label = (session: TrainerScheduleSessionDto) =>
    `${session.classTypeName}, ${formatTimeRange(session.startsAt, session.endsAt)}, ${session.branchName}, ${placesLabel(session.bookedCount, session.capacity)}`;

  return (
    <>
      <ClassDayCards
        cancelledListTestID="agenda-cancelled-list"
        cancelledRows={cancelled.map((session) => {
          const cause = causeLabel(session.cancellation?.cause ?? "studio");
          return (
            <ClassRow
              accessibilityLabel={`${session.classTypeName}, ${formatTimeRange(session.startsAt, session.endsAt)}, ${cause}`}
              detail={cause}
              key={session.sessionId}
              testID={`agenda-cancelled-${session.sessionId}`}
              time={startTime(session.startsAt, session.endsAt)}
              title={session.classTypeName}
            />
          );
        })}
        label={heading}
        reason={cancelledReason(cancelled)}
        rows={others.map((session) => (
          <SessionRow
            accessibilityLabel={label(session)}
            key={session.sessionId}
            onPress={() => onOpen(session.sessionId)}
            places={placesLabel(session.bookedCount, session.capacity)}
            selected={split && session.sessionId === selectedId}
            subtitle={session.branchName}
            testID={`agenda-session-${session.sessionId}`}
            time={startTime(session.startsAt, session.endsAt)}
            title={session.classTypeName}
          />
        ))}
      />
    </>
  );
}
