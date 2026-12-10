import { formatListDate } from "@pilates/api-contracts";
import { boliviaCivilDate, classFigureWhite, NextClassHero } from "@pilates/mobile-core";
import { View } from "react-native";

import { reservationsLabel } from "../ui/capacity-text";
import { startTime } from "../ui/session-time";
import { pendingCardDetail } from "./pending-attendance";

/**
 * The block's top line while taking attendance (redesign E-I06, E-I07; owner
 * question OQ-11 (a)): «Terminó a las 08:50» once the class is over («jue 3
 * dic · terminó a las 08:50» for an earlier day, as E-I14aT), the day
 * and branch until then, «Hoy · Achumani» for today's class. Who is coming
 * (E-I05, E-I09) has no top line.
 */
export function rosterEyebrow({
  branchName,
  endsAt,
  now,
  startsAt,
  taking,
}: {
  branchName: string;
  endsAt: string;
  now: Date;
  startsAt: string;
  taking: boolean;
}): string | undefined {
  if (!taking) return undefined;
  if (new Date(endsAt).getTime() <= now.getTime()) {
    return pendingCardDetail({ endsAt, startsAt }, now);
  }
  const today = boliviaCivilDate(new Date(startsAt)) === boliviaCivilDate(now);
  return `${today ? "Hoy" : formatListDate(startsAt)} · ${branchName}`;
}

/**
 * The roster's Palo de rosa block. Before the class it gives the day, branch
 * and places («vie 27 nov · Achumani · 3/8 reservas»; no places when nobody
 * booked, E-I09); while taking attendance, how many are marked.
 */
export function RosterBlock({
  booked,
  branchName,
  capacity,
  classTypeName,
  endsAt,
  marked,
  now,
  startsAt,
}: {
  booked: number;
  branchName: string;
  capacity: number;
  classTypeName: string;
  endsAt: string;
  /** How many are marked, while taking attendance; undefined before it. */
  marked?: number;
  now: Date;
  startsAt: string;
}) {
  const taking = marked !== undefined;
  const detail = taking
    ? `Marcadas ${marked} de ${booked}`
    : [
        formatListDate(startsAt),
        branchName,
        booked === 0 ? undefined : reservationsLabel({ bookedCount: booked, capacity }),
      ]
        .filter(Boolean)
        .join(" · ");
  return (
    <View testID="roster-block">
      <NextClassHero
        detail={detail}
        // Audit SF-16 (E-I06): «Marcadas N de M» leads with a check.
        detailIcon={taking ? "check" : undefined}
        eyebrow={rosterEyebrow({ branchName, endsAt, now, startsAt, taking })}
        // Audit E32 (E-I05, rule 13): the class's white drawing on the right.
        figure={classFigureWhite(classTypeName)}
        testID="roster-block-hero"
        title={`${startTime(startsAt, endsAt)} · ${classTypeName}`}
      />
    </View>
  );
}
