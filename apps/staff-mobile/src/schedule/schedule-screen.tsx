import {
  getListAdminEvaluationsQueryKey,
  getListSessionAvailabilityQueryKey,
  useListSessionAvailability,
} from "@pilates/api-contracts";
import {
  bookingClosure,
  civilDateRange,
  FootScrollView,
  illustrations,
  ListDetail,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  SegmentedTabs,
  spacing,
  StateScreen,
  surfaces,
  upcomingCivilDates,
  useListDetail,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
  useBoliviaDay,
  useChosenDay,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import { ClassRosterPanel } from "./class-roster-screen";
import { ReviewColumn } from "../administrator/review-pieces";
import { EvaluationsDayList } from "./evaluations-day-list";
import { useOwnRoleLabel } from "../profile/staff-labels";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { useStaffRole } from "../staff-role";
import { BranchField } from "../ui/branch-field";
import { cashBranchesQueryKeys, useCashBranches } from "../ui/branch-chips";
import { DayStrip } from "../ui/day-strip";
import { PlainRow } from "../ui/plain-rows";
import { RootHeader } from "../ui/root-header";
import { allCancelledTitle, countLabel, dayHeading } from "../ui/session-time";
import { cancelledReason } from "../trainer/agenda-cancellations";
import { splitNextClass } from "../trainer/next-class";
import { ClassDayCards } from "../ui/class-day-cards";
import { useMinuteClock } from "../ui/use-minute-clock";
import { scheduleCancelledRows, ScheduleClassRow, ScheduleNextClass } from "./schedule-class-card";
import { EquipmentFaultsRow } from "../equipment-faults/equipment-faults-row";

type ScheduleNavigation = {
  navigate: {
    (screen: "CancelClass" | "EquipmentFaults"): void;
    (screen: "ClassRoster", params: { sessionId: string }): void;
    (screen: "ClientsTab", params: { screen: "ClientSearch" }): void;
  };
};

// «3 clases hoy», or «Martes 3 de noviembre · 3 clases» on another day (FIX-083).
function dayCount(date: string, today: string, count: number, cancelled: number): string {
  if (count === 0 && cancelled > 0) return allCancelledTitle(date, today);
  const classes = countLabel(count, "clase", "clases");
  return date === today ? `${classes} hoy` : `${dayHeading(date)} · ${classes}`;
}

type ScheduleView = "classes" | "evaluations";

/**
 * The week of classes (HOR boards). Each class opens «Clase» (E-H12/H13): on a
 * phone as its own screen, on a tablet beside the list. The Assistant books
 * from a Client's file, so «Reservar para una clienta» opens Clientas; the
 * Coordinator and the Administrator cancel a class from here, and switch to the
 * day's evaluations with «Clases · Evaluaciones» (E-H02/H03/H14).
 */
export function ScheduleScreen() {
  const navigation = useNavigation<ScheduleNavigation>();
  const role = useStaffRole();
  const fetcher = useStaffFetcher();
  const selling = role === "assistant";
  const closed = bookingClosure(useStudioRules(fetcher)) !== null;
  const today = useBoliviaDay();
  const dates = useMemo(() => upcomingCivilDates(today, 7), [today]);
  const [selectedDate, setSelectedDate] = useChosenDay(today);
  const [view, setView] = useState<ScheduleView>("classes");
  const branches = useCashBranches();
  const branch = branches.branch;
  const { from, until } = civilDateRange(selectedDate);
  const sessions = useListSessionAvailability(
    // FIX-052 (n.º 48): cancelled classes keep their place, as on the web.
    { branchId: branch?.id ?? "", from, until, limit: 100, includeCancelled: true },
    { fetcher, query: { enabled: branch !== null, refetchOnMount: "always" } },
  );
  const queryKeys = [getListSessionAvailabilityQueryKey()];
  useRefetchOnFocus(queryKeys);
  // A pull reads what is on screen: the classes, or the day's evaluations.
  const refreshControl = usePullToRefresh([
    ...queryKeys,
    getListAdminEvaluationsQueryKey(),
    ...cashBranchesQueryKeys(),
  ]);
  // Left open, the main card passes to the next class once the first one starts.
  const now = useMinuteClock();
  const several = branches.options.length > 1;
  const roleLabel = useOwnRoleLabel();
  const eyebrow = branch === null || several ? roleLabel : `${roleLabel} · ${branch.name}`;
  // Audit E1 (decision 7, H01T): on a tablet the chosen class stands beside the day.
  const tablet = useIsTablet();
  const dayClasses = (sessions.data?.status === 200 ? sessions.data.data : []).filter(
    (session) => (session.cancellation ?? null) === null,
  );
  const panel = useListDetail(
    dayClasses.map((session) => session.id),
    `${branch?.id}|${selectedDate}`,
  );
  // V10-26: a class cancelled from its own screen leaves the day, and the panel
  // held it. Once the day was read without it, the first one takes its place.
  const read = sessions.data?.status === 200 && !sessions.isFetching;
  if (read && panel.chosenId !== null && !dayClasses.some(({ id }) => id === panel.chosenId)) {
    panel.close();
  }
  // Review of #437: while another day loads the tablet keeps its two columns.
  const loadingDay = sessions.isFetching && dayClasses.length === 0;
  const evaluations = !selling && view === "evaluations";
  const split = !evaluations && tablet && (panel.chosenId !== null || loadingDay);

  const header = <RootHeader eyebrow={eyebrow} title="Horario" />;
  if (branches.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando horario" />
      </Screen>
    );
  }
  if (branches.isError || branch === null) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar las sucursales." onRetry={branches.refetch} />
      </Screen>
    );
  }
  const list = sessions.data?.status === 200 ? sessions.data.data : [];
  const standing = list.filter((session) => (session.cancellation ?? null) === null);
  const cancelled = list.filter((session) => (session.cancellation ?? null) !== null);
  const day = splitNextClass(standing, selectedDate === today, now);
  // Beside the panel every class is a row, the chosen one filled (as Mi agenda, I01T).
  const next = split ? undefined : day.next;
  const rest = split ? standing : day.rest;
  const chosen = standing.find((session) => session.id === panel.chosenId);
  const openClass = (sessionId: string) => navigation.navigate("ClassRoster", { sessionId });
  // E-H02/H03/H14: under the title, for the roles that run the studio.
  const selector = selling ? null : (
    <SegmentedTabs
      accessibilityLabel="Clases o evaluaciones"
      onSelect={setView}
      options={[
        { key: "classes", label: "Clases", testID: "schedule-view-classes" },
        { key: "evaluations", label: "Evaluaciones", testID: "schedule-view-evaluations" },
      ]}
      selected={view}
    />
  );
  // Tester BUG10: both sides share the Branch and the chosen day.
  const week = (
    <View style={[styles.week, several && styles.weekCard]} testID="schedule-week">
      {several ? (
        <View style={styles.branch}>
          <BranchField
            cardInset={spacing.md}
            onSelect={branches.select}
            options={branches.options}
            selectedId={branch.id}
            selectedName={branch.name}
          />
        </View>
      ) : null}
      <DayStrip
        dates={dates}
        onSelect={setSelectedDate}
        outlined={several}
        selected={selectedDate}
        testIDPrefix="schedule-day"
        today={today}
      />
    </View>
  );
  if (evaluations) {
    return (
      <Screen style={styles.screen}>
        {header}
        {/* E-H14T: the day's evaluations in the 560 column. */}
        <ReviewColumn>
          <FootScrollView
            contentContainerStyle={bodyScroll.content}
            refreshControl={refreshControl}
            style={bodyScroll.scroll}
          >
            {selector}
            {week}
            <EvaluationsDayList branchId={branch.id} date={selectedDate} />
          </FootScrollView>
        </ReviewColumn>
      </Screen>
    );
  }

  const scroll = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
    >
      {selector}
      {selling ? null : (
        // E-H03: over the week's closed card, whose border is their last line (344u).
        <RowCard style={several && styles.overCard} testID="schedule-actions">
          <PlainRow
            label="Cancelar una clase"
            onPress={() => navigation.navigate("CancelClass")}
            testID="schedule-cancel-class"
          />
          {/* Owner, 2026-11-28 (E-H03): the Coordinator's equipment faults;
                the Administrator finds them in Pagos (E-D01). */}
          {role === "coordinator" ? <EquipmentFaultsRow /> : null}
        </RowCard>
      )}
      {week}
      {sessions.isPending ? (
        <LoadingState label="Cargando clases" />
      ) : sessions.data?.status !== 200 || readFailed(sessions) ? (
        <QueryFailure
          label="No pudimos cargar las clases."
          onRetry={() => void sessions.refetch()}
        />
      ) : list.length === 0 ? (
        <View style={selling ? styles.emptyDay : styles.emptyDayUnderRows}>
          <StateScreen
            // E-H05a: under the selector and rows the drawing's disc is 104 pt.
            figureSize={selling ? 148 : 104}
            icon="calendar"
            illustration={illustrations.empty}
            layout="inList"
            title="Este día no hay clases"
          />
        </View>
      ) : (
        <>
          {next === undefined ? null : (
            <ScheduleNextClass now={now} onPress={() => openClass(next.id)} session={next} />
          )}
          <ClassDayCards
            cancelledListTestID="schedule-cancelled-list"
            cancelledRows={scheduleCancelledRows(cancelled)}
            foldTestID="schedule-cancelled-fold"
            key={selectedDate}
            label={dayCount(selectedDate, today, standing.length, cancelled.length)}
            reason={cancelledReason(cancelled)}
            rows={rest.map((session) => (
              <ScheduleClassRow
                key={session.id}
                onPress={split ? () => panel.choose(session.id) : () => openClass(session.id)}
                selected={split && session.id === panel.chosenId}
                session={session}
              />
            ))}
          />
        </>
      )}
      {/* Redesign E-H01 (rule 27): the button ends the content, no footer panel. */}
      {selling ? (
        <View style={styles.end}>
          {closed ? (
            <NoticeRow
              icon="info"
              message="Todavía no se puede reservar. Las clientas no ven el horario."
              testID="schedule-not-open"
            />
          ) : (
            <PrimaryButton
              label="Reservar para una clienta"
              onPress={() => navigation.navigate("ClientsTab", { screen: "ClientSearch" })}
              testID="schedule-book-for-client"
            />
          )}
        </View>
      ) : null}
    </FootScrollView>
  );
  if (split) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            chosen === undefined ? (
              <LoadingState label="Cargando la clase" />
            ) : (
              <ClassRosterPanel key={chosen.id} sessionId={chosen.id} />
            )
          }
          list={
            <>
              {header}
              {scroll}
            </>
          }
        />
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      {scroll}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // The state's own air is 24 over and under; the boards give 18 (E-H05) and,
  // under the selector and rows, 4 (E-H05a).
  emptyDay: { marginVertical: -6 },
  emptyDayUnderRows: { marginVertical: -20 },
  end: { marginTop: spacing.xs },
  branch: { justifyContent: "center", minHeight: 44 },
  overCard: { borderBottomWidth: 0 },
  screen: { paddingHorizontal: spacing.lg },
  // Redesign E-H01: with one Branch the day tiles stand on the ground.
  week: { gap: spacing.smLg },
  // Board E-H03 (`semanaCon`, audit E23): with a Branch to pick, the Branch
  // and the days share one closed card (344u).
  weekCard: {
    ...surfaces.outlined,
    gap: spacing.smd,
    paddingBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.xs,
  },
});
