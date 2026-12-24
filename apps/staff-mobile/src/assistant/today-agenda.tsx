import {
  getListSessionAvailabilityQueryKey,
  useListSessionAvailability,
  type SessionAvailabilityDto,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  civilDateRange,
  BoneMainCard,
  LoadingState,
  QueryFailure,
  spacing,
  surfaces,
  Text,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { capacityLine, fullLabel, isFull } from "../ui/capacity-text";
import { ScheduleClassRow } from "../schedule/schedule-class-card";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { splitNextClass } from "../trainer/next-class";
import { minutesLabel, startTime } from "../ui/session-time";
import { TodayHero } from "../ui/today-hero";

type AgendaNavigation = {
  navigate: (screen: "ClassRoster", params: { sessionId: string }) => void;
};

function NextClass({
  now,
  onPress,
  session,
}: {
  now: Date;
  onPress: () => void;
  session: SessionAvailabilityDto;
}) {
  // Redesign E-S01: «3/8 reservas», «Llena» when full.
  const places = isFull(session) ? fullLabel : capacityLine(session);
  const minutes = minutesLabel(session.startsAt, session.endsAt);
  const time = startTime(session.startsAt, session.endsAt);
  return (
    <TodayHero
      accessibilityLabel={`${time}, ${session.classTypeName} con ${session.trainerName}, ${places}, ${minutes}`}
      attendees={session.attendeeInitials ?? []}
      classType={session.classTypeName}
      detail={`${session.trainerName} · ${minutes}`}
      now={now}
      onPress={onPress}
      places={places}
      startsAt={session.startsAt}
      testID={`today-session-${session.id}`}
      title={`${time} · ${session.classTypeName}`}
    />
  );
}

/**
 * E7 pick A: today's next class at the Branch as the 600 hero with who is
 * coming, the `pending` rows, then the «Más tarde» card with the classes after it.
 * The hero and the rows open the class's «Clase» screen.
 */
export function TodayAgenda({ branchId, pending }: { branchId: string; pending: ReactNode }) {
  const fetcher = useStaffFetcher();
  const navigation = useNavigation<AgendaNavigation>();
  // Decision 3.1 (E-H12): the hero and every row open «Clase», back to «Hoy».
  const openClass = (sessionId: string) => navigation.navigate("ClassRoster", { sessionId });
  const { from, until } = civilDateRange(boliviaCivilDate(new Date()));
  const sessions = useListSessionAvailability(
    { branchId, from, until, limit: 100, includeAttendees: true },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  useRefetchOnFocus([getListSessionAvailabilityQueryKey()]);

  // The pending rows always follow the lead, whatever the classes' state.
  const frame = (lead: ReactNode, after: ReactNode = null) => (
    <View style={styles.agenda}>
      {lead}
      {pending}
      {after}
    </View>
  );
  // E-S01c: the next class's main card holds its place, «Pendientes» after it.
  if (sessions.isPending)
    return frame(
      <LoadingState label="Cargando las clases de hoy">
        <BoneMainCard height={150} />
      </LoadingState>,
    );
  if (sessions.data?.status !== 200 || readFailed(sessions)) {
    return frame(
      <QueryFailure
        label="No pudimos cargar las clases de hoy."
        onRetry={() => void sessions.refetch()}
      />,
    );
  }
  const now = new Date();
  const { next, rest } = splitNextClass(sessions.data.data, true, now);
  if (next === undefined) {
    return frame(
      <View style={styles.emptyCard}>
        <Text style={styles.empty} variant="cuerpo">
          Hoy no quedan clases en esta sucursal.
        </Text>
      </View>,
    );
  }
  const later = rest.filter((session) => new Date(session.startsAt) > new Date(next.startsAt));
  return frame(
    <NextClass now={now} onPress={() => openClass(next.id)} session={next} />,
    later.length === 0 ? null : (
      <RowCard label="Más tarde" testID="today-later">
        {later.map((session) => (
          <ScheduleClassRow
            key={session.id}
            onPress={() => openClass(session.id)}
            session={session}
          />
        ))}
      </RowCard>
    ),
  );
}

const styles = StyleSheet.create({
  agenda: { gap: spacing.md },
  // E-S02: the quiet sentence is `cuerpo` between its own lines, never Lora.
  empty: { textAlign: "center" },
  emptyCard: { ...surfaces.card, paddingVertical: spacing.xl },
});
