import type { TrainerScheduleSessionDto } from "@pilates/api-contracts";
import { classFigureWhite, formatTimeRange, MainCard } from "@pilates/mobile-core";
import { View } from "react-native";

import { capacityLine, fullLabel, isFull } from "../ui/capacity-text";
import { minutesLabel, startTime } from "../ui/session-time";
import { nextClassEyebrow } from "./next-class";

/**
 * Redesign E-I01 (owner decisions 8 and 6): today's next class leads Mi
 * agenda as the main card: the moment, the hour and class, the branch and
 * length, the places with the person icon, the class drawing and
 * «Ver la lista». No pill and no initials: who is coming is the list it opens.
 */
export function TrainerNextClass({
  now,
  onOpen,
  session,
}: {
  now: Date;
  onOpen: (sessionId: string) => void;
  session: TrainerScheduleSessionDto;
}) {
  // Redesign E-I01: «3/8 reservas», «Llena» when full.
  const places = isFull(session) ? fullLabel : capacityLine(session);
  const eyebrow = nextClassEyebrow(session.startsAt, now);
  return (
    <View testID="next-class-hero">
      <MainCard
        compact
        eyebrow={eyebrow}
        figure={{
          bottom: 50,
          right: 0,
          source: classFigureWhite(session.classTypeName),
          width: 118,
        }}
        lines={[
          {
            icon: "pin",
            text: `${session.branchName} · ${minutesLabel(session.startsAt, session.endsAt)}`,
          },
          { icon: "person", text: places },
        ]}
        link={{
          accessibilityLabel: `${session.classTypeName}, ${formatTimeRange(session.startsAt, session.endsAt)}, ${session.branchName}, ${places}, ${eyebrow}. Ver la lista`,
          label: "Ver la lista",
          onPress: () => onOpen(session.sessionId),
          testID: `agenda-session-${session.sessionId}`,
        }}
        title={`${startTime(session.startsAt, session.endsAt)} · ${session.classTypeName}`}
        titleIsHour
      />
    </View>
  );
}
