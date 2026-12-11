import type { SessionAvailabilityDto } from "@pilates/api-contracts";
import { ClassRow, formatTimeRange } from "@pilates/mobile-core";

import { causeLabel } from "../trainer/agenda-cancellations";
import { capacityLine, fullLabel, sessionCapacity } from "../ui/capacity-text";
import { minutesLabel, startTime } from "../ui/session-time";
import { SessionRow } from "../ui/session-row";
import { TodayHero } from "../ui/today-hero";

/** Today's next class on Horario (ClaseE); it opens «Clase» (E-H01 → H12). */
export function ScheduleNextClass({
  now,
  onPress,
  session,
}: {
  now: Date;
  onPress?: () => void;
  session: SessionAvailabilityDto;
}) {
  const { full } = sessionCapacity(session);
  // Redesign E-H01: «3/8 reservas» (with the places left on one line), «Llena» when full.
  const places = full ? fullLabel : capacityLine(session);
  const minutes = minutesLabel(session.startsAt, session.endsAt);
  const waitlist = session.waitlistCount > 0 ? ` · ${session.waitlistCount} en espera` : "";
  return (
    <TodayHero
      // Audit E31 (rule 13): the class's white drawing on the right of the card.
      classType={session.classTypeName}
      accessibilityLabel={`${startTime(session.startsAt, session.endsAt)}, ${session.classTypeName} con ${session.trainerName}, ${places}, ${minutes}${waitlist.replace(" ·", ",")}`}
      // The branch is in the header already (E-H01): «Daniela Ortiz · 50 min».
      detail={`${session.trainerName} · ${minutes}${waitlist}`}
      now={now}
      onPress={onPress}
      places={places}
      startsAt={session.startsAt}
      testID={`schedule-session-${session.id}`}
      title={`${startTime(session.startsAt, session.endsAt)} · ${session.classTypeName}`}
    />
  );
}

/**
 * FIX-083 (Horario pick A) on the shared class row (ClaseE, FIX-089): the
 * start, the class over its Trainer and length, «N/M reservas» and «quedan k
 * lugares»; a full class is the one exception and takes the «Llena» pill.
 */
export function ScheduleClassRow({
  onPress,
  selected = false,
  session,
}: {
  /** E-H01: a row opens «Clase»; on a tablet, beside the list (H12T). */
  onPress?: () => void;
  selected?: boolean;
  session: SessionAvailabilityDto;
}) {
  const time = startTime(session.startsAt, session.endsAt);
  const capacity = sessionCapacity(session);
  const minutes = minutesLabel(session.startsAt, session.endsAt);
  const waitlist = session.waitlistCount > 0 ? ` · ${session.waitlistCount} en espera` : "";
  return (
    <SessionRow
      accessibilityLabel={`${time}, ${session.classTypeName} con ${session.trainerName}, ${capacity.label}, ${minutes}${waitlist.replace(" ·", ",")}`}
      onPress={onPress}
      seats={session}
      selected={selected}
      subtitle={`${session.trainerName} · ${minutes}${waitlist}`}
      testID={`schedule-session-${session.id}`}
      time={time}
      title={session.classTypeName}
    />
  );
}

/** The day's cancelled classes as rows, for the fold of `ClassDayCards`: each with its cause. */
export function scheduleCancelledRows(sessions: readonly SessionAvailabilityDto[]) {
  return sessions.map((session) => {
    const cause = causeLabel(session.cancellation?.cause ?? "studio");
    return (
      <ClassRow
        accessibilityLabel={`${session.classTypeName}, ${formatTimeRange(session.startsAt, session.endsAt)}, ${cause}`}
        detail={cause}
        key={session.id}
        testID={`schedule-cancelled-${session.id}`}
        time={startTime(session.startsAt, session.endsAt)}
        title={session.classTypeName}
      />
    );
  });
}
