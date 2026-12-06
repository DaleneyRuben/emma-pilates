import {
  getTrainerSessionRoster,
  useGetTrainerSessionRoster,
  type TrainerRosterBookingDto,
} from "@pilates/api-contracts";
import {
  EmptyState,
  FootScrollView,
  illustrations,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { type ReactNode, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { createTrainerApi } from "../trainer-api";
import { BackBar } from "../ui/back-bar";
import { useHasStarted } from "../ui/use-has-started";
import { useMinuteClock } from "../ui/use-minute-clock";
import { useIsTablet } from "../ui/use-is-tablet";
import { countLabel } from "../ui/session-time";
import { RosterBlock } from "./roster-block";
import { AttendanceRow, ComingRow, countNewClients, type AttendanceOutcome } from "./roster-rows";
import { requireOk } from "./require-ok";
import { FootColumnScrollView } from "../ui/foot-column";

type TrainerRosterNavigation = {
  goBack: () => void;
  navigate: (screen: "ReportFault", params: { sessionId: string }) => void;
  popTo: (screen: "Agenda", params: { attendanceSaved: true }, options: { merge: boolean }) => void;
};

function savedOutcomes(bookings: TrainerRosterBookingDto[]): Record<string, AttendanceOutcome> {
  return Object.fromEntries(
    bookings.flatMap((booking) =>
      booking.attendanceOutcome === undefined || booking.attendanceOutcome === null
        ? []
        : [[booking.bookingId, booking.attendanceOutcome]],
    ),
  );
}

/**
 * S03, E6 B + A (board E6C): before the class, who is coming and «Tomar
 * asistencia»; once the class starts, or on that tap, the same screen takes
 * attendance with «Vino» / «No vino». Saving waits for the start (owner,
 * 2026-11-03), which the backend enforces too. Boards I05–I09: the band stays
 * fixed, the list is one white card under its label, and the actions sit in
 * the white footer above the tab bar.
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
  const [edits, setEdits] = useState<Record<string, AttendanceOutcome>>({});
  const [taking, setTaking] = useState(false);
  const [saveError, setSaveError] = useState(false);
  // Owner, 2026-11-03: attendance opens when the class starts, with no closing
  // time; a roster opened before the start opens it by itself at the start.
  const started = useHasStarted(
    roster.data?.status === 200 ? roster.data.data.startsAt : undefined,
  );
  const now = useMinuteClock();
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
  const outcomes = { ...savedOutcomes(session.bookings), ...edits };
  const empty = session.bookings.length === 0;
  const attendance = started || taking;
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
      if (embedded) {
        // Beside Mi agenda the list stays: read the saved marks back.
        setEdits({});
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
  const missing = session.bookings.length - marked;
  const reportFault = (
    <TextButton
      label="Reportar una falla de equipo"
      onPress={() => navigation.navigate("ReportFault", { sessionId: session.sessionId })}
      style={styles.reportFault}
      testID="roster-report-fault"
    />
  );

  const title = attendance
    ? "Asistencia"
    : empty
      ? "Quién viene"
      : `Quién viene · ${countLabel(session.bookings.length, "clienta", "clientas")}`;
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
            newClients={countNewClients(session.bookings)}
            now={now}
            startsAt={session.startsAt}
          />
          {empty ? (
            <EmptyState
              icon="calendar"
              illustration={illustrations.side}
              message="No hay reservas para esta clase."
              title="Sin reservas"
              variant="card"
            />
          ) : (
            <RowCard label={embedded ? title : undefined} testID="roster-list">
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
          {saveError ? <NoticeRow bordered message="No pudimos guardar la asistencia." /> : null}
          {/* Redesign E-I05, E-I06 (rule 27): the actions end the content. */}
          <View style={styles.end} testID="roster-footer">
            {attendance ? (
              <>
                {missing > 0 && !empty ? (
                  <Text style={styles.missing} variant="secundario">
                    {`Falta marcar a ${countLabel(missing, "clienta", "clientas")}.`}
                  </Text>
                ) : null}
                <PrimaryButton
                  disabled={empty || !complete || !started}
                  disabledReason={
                    started || empty
                      ? undefined
                      : "Podrás guardar la asistencia cuando empiece la clase."
                  }
                  label="Guardar asistencia"
                  onPress={() => void saveAttendance()}
                  testID="roster-save"
                />
              </>
            ) : null}
            {!attendance && !empty ? (
              <PrimaryButton
                label="Tomar asistencia"
                onPress={() => setTaking(true)}
                testID="roster-take-attendance"
              />
            ) : null}
            {reportFault}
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
  missing: { textAlign: "center" },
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
