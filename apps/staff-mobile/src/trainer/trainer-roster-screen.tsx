import {
  getGetTrainerSessionRosterQueryKey,
  getListTrainerPendingAttendanceQueryKey,
  getListTrainerScheduleQueryKey,
  getTrainerSessionRoster,
  useGetTrainerSessionRoster,
  type TrainerRosterBookingDto,
} from "@pilates/api-contracts";
import {
  FootScrollView,
  formatStartTime,
  illustrations,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  SectionTitle,
  SmallButton,
  StateScreen,
  spacing,
  surfaces,
  TextButton,
  usePullToRefresh,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { type ReactNode, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { createTrainerApi } from "../trainer-api";
import { BackBar } from "../ui/back-bar";
import { useHasStarted } from "../ui/use-has-started";
import { useMinuteClock } from "../ui/use-minute-clock";
import { useIsTablet } from "../ui/use-is-tablet";
import type { AttendanceOutcome } from "../ui/attendance-choice";
import { RosterBlock } from "./roster-block";
import { AttendanceRow, ComingRow } from "./roster-rows";
import { useRosterMarks } from "./pre-class-marks";
import { requireOk } from "./require-ok";
import { FootColumnScrollView } from "../ui/foot-column";

type TrainerRosterNavigation = {
  goBack: () => void;
  navigate: (screen: "ReportFault", params: { sessionId: string }) => void;
  popTo: (screen: "Agenda", params: { attendanceSaved: true }, options: { merge: boolean }) => void;
};

/**
 * Each booking's starting mark: the saved outcome, or «Asistió» for one the
 * front desk saw arrive (redesign E-I16, editable), else none.
 */
function startingOutcomes(bookings: TrainerRosterBookingDto[]): Record<string, AttendanceOutcome> {
  return Object.fromEntries(
    bookings.flatMap((booking) =>
      booking.attendanceOutcome !== undefined && booking.attendanceOutcome !== null
        ? [[booking.bookingId, booking.attendanceOutcome]]
        : booking.arrived === true
          ? [[booking.bookingId, "attended"]]
          : [],
    ),
  );
}

/**
 * S03, E6 B + A, redesign E-I05–E-I09 and E-I16: before the class, who is
 * coming and «Tomar asistencia»; once the class starts, or on that tap, the
 * same screen takes attendance with «Asistió» / «Faltó». Saving waits for the
 * start (owner, 2026-11-03), which the backend enforces too; marks made
 * before it stay on the device until saved (decision 1.2b).
 */
export function TrainerRosterScreen({
  embedded = false,
  route,
}: {
  /** Redesign I01T (decision 7): beside Mi agenda on a tablet, titled without a way back. */
  embedded?: boolean;
  route: { params: { sessionId: string } };
}) {
  const navigation = useNavigation<TrainerRosterNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const tablet = useIsTablet();
  const roster = useGetTrainerSessionRoster(route.params.sessionId, {
    fetcher,
    query: {
      queryFn: ({ signal }) =>
        getTrainerSessionRoster(route.params.sessionId, { signal }, fetcher).then((response) =>
          requireOk(response, "The roster could not be loaded"),
        ),
      refetchOnMount: "always",
    },
  });
  // The Trainer's taps sit over the saved outcomes, so a refetch never undoes a tap.
  const {
    clear: clearMarks,
    marks: edits,
    setMarks: setEdits,
    stored,
  } = useRosterMarks(route.params.sessionId);
  const [tapped, setTaking] = useState(false);
  const [saveError, setSaveError] = useState(false);
  // Owner, 2026-11-03: attendance opens when the class starts, with no closing
  // time; a roster opened before the start opens it by itself at the start.
  const started = useHasStarted(
    roster.data?.status === 200 ? roster.data.data.startsAt : undefined,
  );
  const now = useMinuteClock();
  // Tester (final recheck): a pull reads the roster again, and the agenda its
  // count comes from, and waits for both.
  const refreshKeys = useMemo(
    () => [
      getGetTrainerSessionRosterQueryKey(route.params.sessionId),
      getListTrainerScheduleQueryKey(),
    ],
    [route.params.sessionId],
  );
  const refreshControl = usePullToRefresh(refreshKeys);
  const trainerApi = useMemo(() => createTrainerApi(fetcher), [fetcher]);

  if (roster.isPending)
    return (
      <Screen style={styles.centered}>
        <LoadingState label="Cargando lista" />
      </Screen>
    );
  if (roster.isError || roster.data === undefined || roster.data.status !== 200)
    return (
      <Screen style={styles.screen}>
        {/* E30 (redesign E-I05a): the failure keeps the header and the way back. */}
        <BackBar
          back={embedded ? undefined : "Agenda"}
          onBack={embedded ? undefined : () => navigation.goBack()}
          title="Quién viene"
        />
        <QueryFailure
          label="No pudimos cargar la lista de asistencia."
          onRetry={() => void roster.refetch()}
        />
      </Screen>
    );

  const session = roster.data.data;
  const outcomes = { ...startingOutcomes(session.bookings), ...edits };
  const empty = session.bookings.length === 0;
  // Marks kept from an earlier visit bring her back to attendance.
  const attendance = started || tapped || stored;
  const complete = session.bookings.every((booking) => outcomes[booking.bookingId] !== undefined);
  const saveAttendance = async () => {
    setSaveError(false);
    try {
      await trainerApi.saveAttendance(
        session.sessionId,
        session.bookings.map((booking) => ({
          bookingId: booking.bookingId,
          outcome: outcomes[booking.bookingId],
        })),
      );
      // Owner, 2026-11-28: the roster has done its job; back to the Agenda,
      // which says «Asistencia guardada». Reopening the class shows the marks.
      clearMarks();
      // Round 4 (E-I14d): Mi agenda's card moves on to the next class owing attendance.
      for (const queryKey of [
        getListTrainerPendingAttendanceQueryKey(),
        getListTrainerScheduleQueryKey(),
      ])
        void queryClient.invalidateQueries({ queryKey });
      if (embedded) {
        // Beside Mi agenda the list stays: read the saved marks back.
        setTaking(false);
        void roster.refetch();
      }
      navigation.popTo("Agenda", { attendanceSaved: true }, { merge: true });
    } catch {
      setSaveError(true);
    }
  };

  const marked = session.bookings.filter(
    (booking) => outcomes[booking.bookingId] !== undefined,
  ).length;
  const unmarked = session.bookings.filter((booking) => outcomes[booking.bookingId] === undefined);
  // Redesign E-I06: marks only the unmarked ones; gone once all are marked (E-I16aT).
  const markAll = (
    <SmallButton
      label="Marcar a todas: asistió"
      onPress={() =>
        setEdits((current) => ({
          ...current,
          ...Object.fromEntries(unmarked.map((booking) => [booking.bookingId, "attended"])),
        }))
      }
      testID="roster-mark-all"
    />
  );
  // Decision 1.3: the fault link stays on who is coming and leaves attendance,
  // except on a class nobody booked (E-I09a).
  const reportFault = (
    <TextButton
      label="Reportar una falla de equipo"
      onPress={() => navigation.navigate("ReportFault", { sessionId: session.sessionId })}
      style={styles.reportFault}
      testID="roster-report-fault"
    />
  );

  // Redesign E-I05: «Quién viene» with no count.
  const title = attendance ? "Asistencia" : "Quién viene";
  // Redesign I01T: beside Mi agenda the list has no screen of its own and no
  // title bar; the class block leads and the rows take the title.
  const Frame = embedded ? View : Screen;
  const Scroll = embedded ? FootColumnScrollView : FootScrollView;
  return (
    <Frame
      style={embedded ? styles.panel : styles.screen}
      testID={embedded ? "roster-panel" : undefined}
    >
      {/* Redesign E-I05, E-I06: the page is titled by what it holds, back to «Agenda». */}
      {embedded ? null : <BackBar back="Agenda" onBack={() => navigation.goBack()} title={title} />}
      <Scroll
        contentContainerStyle={[bodyScroll.content, tablet && !embedded && styles.tablet]}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
        testID="roster-scroll"
      >
        <PanelSheet on={embedded}>
          <RosterBlock
            booked={session.bookings.length}
            branchName={session.branchName}
            capacity={session.capacity}
            classTypeName={session.classTypeName}
            endsAt={session.endsAt}
            marked={attendance ? marked : undefined}
            now={now}
            startsAt={session.startsAt}
          />
          {/* Redesign E-I01T: beside Mi agenda the rows take the title, over the secondary. */}
          {embedded && !empty ? <SectionTitle>{title}</SectionTitle> : null}
          {attendance && unmarked.length > 0 ? markAll : null}
          {empty ? (
            // Redesign E-I09: the title alone.
            <StateScreen
              icon="calendar"
              illustration={illustrations.side}
              layout="card"
              testIDPrefix="empty-state"
              title="Sin reservas"
            />
          ) : (
            <RowCard testID="roster-list">
              {session.bookings.map((booking) =>
                attendance ? (
                  <AttendanceRow
                    booking={booking}
                    fetcher={fetcher}
                    key={booking.bookingId}
                    onChoose={(outcome) =>
                      setEdits((current) => ({ ...current, [booking.bookingId]: outcome }))
                    }
                    outcome={outcomes[booking.bookingId]}
                  />
                ) : (
                  <ComingRow booking={booking} fetcher={fetcher} key={booking.bookingId} />
                ),
              )}
            </RowCard>
          )}
          {saveError ? (
            <NoticeRow bordered danger message="No pudimos guardar la asistencia." />
          ) : null}
          {/* Redesign E-I05, E-I06 (rule 27): the actions end the content. */}
          <View style={styles.end} testID="roster-footer">
            {attendance ? (
              // Redesign E-I07 and owner question OQ-7 (a): before the start the
              // disabled button says when it opens; after it, «Guardar asistencia»
              // stays disabled until every Client is marked.
              <PrimaryButton
                disabled={empty || !complete || !started}
                label={
                  started
                    ? "Guardar asistencia"
                    : `Guardar a las ${formatStartTime(session.startsAt)}`
                }
                onPress={() => void saveAttendance()}
                testID="roster-save"
              />
            ) : null}
            {!attendance && !empty ? (
              <PrimaryButton
                label="Tomar asistencia"
                onPress={() => setTaking(true)}
                testID="roster-take-attendance"
              />
            ) : null}
            {!attendance || empty ? reportFault : null}
          </View>
        </PanelSheet>
      </Scroll>
    </Frame>
  );
}

/** Audit SF-07 (E-I01T): beside Mi agenda the class stands on one white panel. */
function PanelSheet({ children, on }: { children: ReactNode; on: boolean }) {
  if (!on) return children;
  return (
    <View style={styles.sheet} testID="roster-sheet">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { alignItems: "center", flex: 1, gap: spacing.lg, justifyContent: "center" },
  panel: { flex: 1, paddingTop: spacing.sm },
  end: { gap: spacing.sm, marginTop: spacing.xs },
  // Redesign E-I05: the link is centred under the button, underlined.
  reportFault: { alignSelf: "center", paddingHorizontal: 0 },
  screen: { paddingHorizontal: spacing.lg },
  sheet: {
    ...surfaces.card,
    borderRadius: 26,
    boxShadow: "0 10px 26px -18px rgba(147,97,93,0.6)",
    gap: spacing.md,
    padding: spacing.mdLg,
  },
  // On a tablet the roster keeps a phone's column, so the block never stretches.
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
});
