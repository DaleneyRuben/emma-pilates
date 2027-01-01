import {
  getListTrainerPendingAttendanceQueryKey,
  getListTrainerScheduleQueryKey,
  useGetCurrentStaffMemberProfile,
  useListTrainerSchedule,
  staffRoleLabel,
} from "@pilates/api-contracts";
import {
  BrandToast,
  BoneList,
  BoneMainCard,
  BoneTitle,
  FootScrollView,
  LoadingState,
  OutlinedButton,
  QueryFailure,
  Screen,
  SmallButton,
  spacing,
  illustrations,
  StateScreen,
  surfaces,
  upcomingCivilDates,
  usePullToRefresh,
  useStickyNotice,
  useRefetchOnFocus,
  useBoliviaDay,
  useChosenDay,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, CardLabel } from "../ui/card-pieces";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { DayStrip } from "../ui/day-strip";
import { useRoleDayEyebrow } from "../ui/role-day-eyebrow";
import { RootHeader } from "../ui/root-header";
import { dayHeading } from "../ui/session-time";
import { useIsTablet } from "../ui/use-is-tablet";
import { TrainerRosterScreen } from "./trainer-roster-screen";
import { TrainerNextClass } from "./next-class-card";
import { splitNextClass } from "./next-class";
import { agendaHeading, trainerAgendaSessions } from "./agenda-cancellations";
import { AgendaDay } from "./agenda-day";
import { agendaDayQuery, useWeekClassCounts } from "./agenda-schedule-query";
import { FootColumn, FootColumnScrollView } from "../ui/foot-column";
import { usePendingAttendance } from "./pending-attendance";
import { PendingAttendanceCard } from "./pending-attendance-card";
import { PendingAttendanceSheet } from "./pending-attendance-sheet";
import { useAgendaClock } from "./agenda-clock";

type TrainerAgendaNavigation = {
  navigate: (screen: "Roster", params: { sessionId: string }) => void;
  setParams: (params: { attendanceSaved?: true }) => void;
};

/**
 * S02 Mi agenda (v2): it opens on today and shows no past day, since
 * attendance is never corrected (owner, 2026-11-02); «Hoy» comes back to it.
 * E1 B «La semana de un vistazo»: the strip counts each day's classes. Boards
 * I01–I04: the band stays fixed; the week, the hero and the day's cards scroll.
 */
export function TrainerAgendaScreen({
  route,
}: {
  route?: { params?: { attendanceSaved?: true } };
} = {}) {
  const navigation = useNavigation<TrainerAgendaNavigation>();
  // Owner, 2026-11-28: the roster comes back here once attendance is saved.
  const dismissSaved = () => navigation.setParams({ attendanceSaved: undefined });
  const saved = useStickyNotice(route?.params?.attendanceSaved, dismissSaved);
  const fetcher = useStaffFetcher();
  const profile = useGetCurrentStaffMemberProfile({ fetcher });
  const today = useBoliviaDay();
  const dates = useMemo(() => upcomingCivilDates(today, 7), [today]);
  const [selectedDate, setSelectedDate] = useChosenDay(today);
  // Redesign I01T (decision 7): on a tablet the chosen class's list stands beside the day.
  const [chosenId, setChosenId] = useState<string | undefined>();
  // FIX-042: the day's cancelled classes come too, shown muted in place.
  const params = { on: selectedDate, includeCancelled: true };
  const schedule = useListTrainerSchedule(params, {
    fetcher,
    query: { queryFn: agendaDayQuery(selectedDate, fetcher).queryFn, refetchOnMount: "always" },
  });
  const counts = useWeekClassCounts(dates, fetcher);
  // Owner round 4 (follow-up 336): the classes still owing attendance, oldest first.
  const owing = usePendingAttendance(today, fetcher);
  const pending = owing.classes;
  const [pendingSheet, setPendingSheet] = useState(false);
  const tablet = useIsTablet();
  const queryKeys = [getListTrainerScheduleQueryKey(), getListTrainerPendingAttendanceQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  useAgendaClock(today, fetcher, queryKeys);

  const firstName = profile.data?.status === 200 ? profile.data.data.name.split(" ")[0] : undefined;
  const gender = profile.data?.status === 200 ? profile.data.data.gender : undefined;
  const eyebrow = useRoleDayEyebrow(staffRoleLabel("trainer", gender), today);
  const isToday = selectedDate === today;
  // 10A: over her one column the greeting keeps its edges; over the day beside a list, the screen's.
  const header = (beside: boolean) => (
    <RootHeader
      bell
      eyebrow={eyebrow}
      label="Mi agenda"
      tabletWidth={beside ? undefined : 560}
      title={firstName === undefined ? "Hola" : `Hola, ${firstName}`}
    />
  );
  const week = (
    <View style={styles.week} testID="agenda-week-card">
      <View style={styles.weekTitle}>
        <View style={styles.weekLabel}>
          <CardLabel title>Esta semana · clases por día</CardLabel>
        </View>
        {/* Audit SF-14 (E-I04): «Hoy» is the kit's small outline button. */}
        <SmallButton label="Hoy" onPress={() => setSelectedDate(today)} testID="agenda-today" />
      </View>
      <DayStrip
        counts={counts}
        dates={dates}
        onSelect={setSelectedDate}
        outlined
        selected={selectedDate}
        testIDPrefix="agenda-day"
        today={today}
      />
    </View>
  );

  if (schedule.isPending)
    return (
      <Screen style={styles.screen}>
        {header(false)}
        {/* E-A12 / E-A12T: the next class's card first, as when it has loaded. */}
        <View style={[styles.loading, tablet && styles.tablet]} testID="agenda-loading">
          <BoneMainCard height={150} />
          {week}
          <LoadingState label="Cargando agenda">
            <BoneTitle width={130} />
            <BoneList rows={3} />
          </LoadingState>
        </View>
      </Screen>
    );
  if (schedule.data?.status !== 200 || readFailed(schedule))
    return (
      <Screen style={styles.screen}>
        {header(false)}
        <View style={[styles.fill, tablet && styles.tablet]}>
          <QueryFailure
            label="No pudimos cargar tu agenda."
            onRetry={() => void schedule.refetch()}
          />
        </View>
      </Screen>
    );

  // Design principles §5: an unpaid cancel (too few bookings) leaves her agenda.
  const sessions = trainerAgendaSessions(schedule.data?.data ?? []);
  const now = new Date();
  const standing = sessions.filter((session) => (session.cancellation ?? null) === null);
  // E-I14–E-I14d: the oldest class owing attendance is the one main card, so
  // today's next class turns into a row and a tablet keeps one column (E-I14T).
  const owed = pending[0];
  const { next } = splitNextClass(standing, isToday && owed === undefined, now);
  const chosen = standing.some((session) => session.sessionId === chosenId)
    ? chosenId
    : (next ?? standing[0])?.sessionId;
  // With no standing class there is no list to show beside the day: one column.
  const split = tablet && chosen !== undefined && owed === undefined;
  const selectedId = split ? chosen : undefined;
  const open = (sessionId: string) =>
    split ? setChosenId(sessionId) : navigation.navigate("Roster", { sessionId });
  const dayName = isToday ? "Hoy" : dayHeading(selectedDate).split(" ")[0];
  // Beside the roster the split, not the day's scroll, reaches the foot.
  const Scroll = split ? FootColumnScrollView : FootScrollView;
  const body = (
    <Scroll
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
      testID="agenda-scroll"
    >
      <View style={[styles.column, tablet && !split && styles.tablet]} testID="agenda-column">
        {/* Redesign E-I01 (decision 8): today's next class on top, the week under it. */}
        {owing.failed ? (
          <QueryFailure
            label="No pudimos cargar las asistencias."
            onRetry={owing.retry}
            variant="card"
          />
        ) : null}
        {owed === undefined ? null : (
          <PendingAttendanceCard
            more={pending.length - 1}
            now={now}
            onMore={() => setPendingSheet(true)}
            onOpen={open}
            session={owed}
          />
        )}
        {next === undefined || split ? null : (
          <TrainerNextClass now={now} onOpen={open} session={next} />
        )}
        {week}
        {sessions.length === 0 ? (
          // Redesign E-I02–E-I04 (E32 follows the board): the side drawing, no note.
          <View style={isToday ? styles.emptyToday : surfaces.controls} testID="agenda-empty">
            <StateScreen
              flush
              illustration={illustrations.empty}
              layout="ground"
              title={
                isToday
                  ? "Hoy no tienes clases"
                  : `El ${dayHeading(selectedDate).toLowerCase().split(" ").slice(0, 2).join(" ")} no tienes clases`
              }
            >
              {isToday ? null : (
                // Board I04: the way back to today is the secondary button.
                <View style={styles.backToToday}>
                  <OutlinedButton
                    label="Ver mis clases de hoy"
                    onPress={() => setSelectedDate(today)}
                  />
                </View>
              )}
            </StateScreen>
          </View>
        ) : (
          <AgendaDay
            heading={agendaHeading(dayName, sessions)}
            isToday={isToday && owed === undefined}
            now={now}
            onOpen={open}
            selectedId={selectedId}
            sessions={sessions}
            split={split}
          />
        )}
      </View>
    </Scroll>
  );
  return (
    <Screen style={styles.screen}>
      {header(split)}
      {split ? (
        <FootColumn style={styles.split} testID="agenda-split">
          <View style={styles.half}>{body}</View>
          <View style={styles.half} testID="agenda-roster-panel">
            {selectedId === undefined ? null : (
              <TrainerRosterScreen
                embedded
                key={selectedId}
                route={{ params: { sessionId: selectedId } }}
              />
            )}
          </View>
        </FootColumn>
      ) : (
        body
      )}
      {pendingSheet ? (
        <PendingAttendanceSheet
          classes={pending}
          now={now}
          onClose={() => setPendingSheet(false)}
          onOpen={(sessionId) => {
            setPendingSheet(false);
            navigation.navigate("Roster", { sessionId });
          }}
        />
      ) : null}
      {saved === null ? null : <BrandToast onClose={dismissSaved} title="Asistencia guardada" />}
    </Screen>
  );
}

const styles = StyleSheet.create({
  backToToday: { alignSelf: "stretch", marginTop: spacing.xs },
  column: { gap: spacing.smLg },
  // E-I04a: under the week.
  emptyToday: { ...surfaces.card, paddingBottom: spacing.sm },
  half: { flex: 1, minWidth: 0 },
  // A tablet day with nothing to list beside it keeps a phone's centred column.
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
  split: { flex: 1, flexDirection: "row", gap: spacing.xl },
  loading: { flex: 1, gap: spacing.smLg, paddingTop: spacing.md },
  fill: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  // The week is a closed card, its label inside (board I01, 344u).
  week: {
    ...surfaces.outlined,
    gap: spacing.sm,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.md,
  },
  weekTitle: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingLeft: spacing.xs,
  },
  weekLabel: { flex: 1 },
});
