import { formatListDate, type SessionDetailDto } from "@pilates/api-contracts";
import {
  BrandToast,
  boliviaCivilDate,
  bookingClosure,
  FootScrollView,
  LoadingState,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  UndoToast,
  useIsTablet,
  useStudioRules,
  useTransientNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { Fragment, useState } from "react";
import { StyleSheet, View } from "react-native";

import { ReviewColumn } from "../administrator/review-pieces";
import type { ClassRosterParams } from "../navigation/staff-route-params";
import { AssistantApiError } from "../assistant/assistant-api";
import { waitlistClosedLine } from "../assistant/booking-refusals";
import { isWaitlistClosed } from "../assistant/waitlist-closed";
import { useStaffFetcher } from "../staff-fetcher";
import { useStaffRole } from "../staff-role";
import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { minutesLabel, startTime } from "../ui/session-time";
import { useMinuteClock } from "../ui/use-minute-clock";
import { AddClientSheets } from "./add-client-sheet";
import { BookedRows, ClassRosterHero, ClassSummaryHero, WaitlistRows } from "./class-roster-rows";
import { useClassRoster } from "./use-class-roster";

type ClientFile = { clientId: string };
type RosterNavigation = {
  getState: () => { routeNames: readonly string[] } | undefined;
  goBack: () => void;
  navigate: {
    (screen: "ClientOverview", params: ClientFile): void;
    (
      tab: "ClientsTab",
      nested: { screen: "ClientOverview"; params: ClientFile; initial: false },
    ): void;
    (screen: "CancelSession", params: { sessionId: string }): void;
  };
};

const bookedNotice = "Reserva confirmada";
const toastMilliseconds = 4000;

type Day = { eyebrow: string; inSentence: string };

/** «Hoy» / «hoy», or «Vie 27 nov» / «vie 27 nov», for the class's day. */
function classDay(startsAt: string, now: Date): Day {
  if (boliviaCivilDate(new Date(startsAt)) === boliviaCivilDate(now)) {
    return { eyebrow: "Hoy", inSentence: "hoy" };
  }
  const date = formatListDate(startsAt);
  return { eyebrow: date.charAt(0).toUpperCase() + date.slice(1), inSentence: date };
}

/**
 * E-H12/H13 «Clase» on a phone: the class in the header («Cadillac · 11:00»),
 * back to Horario or Hoy. Opened from a class row or the «Próxima» card.
 */
export function ClassRosterScreen({ route }: { route: { params: ClassRosterParams } }) {
  // The front desk's boards (E-H12 to E-H12dT) draw the branch; the others' do not.
  const decoration = useStaffRole() === "assistant" ? "rama" : "none";
  return (
    <Screen decoration={decoration} style={styles.screen} testID="class-roster">
      <ClassRoster sessionId={route.params.sessionId} />
    </Screen>
  );
}

/** E-H12T/H02T: the same class beside Horario's list on a tablet. */
export function ClassRosterPanel({ sessionId }: { sessionId: string }) {
  return (
    <Screen style={styles.screen} testID="class-roster-panel">
      <ClassRoster panel sessionId={sessionId} />
    </Screen>
  );
}

function ClassRoster({ panel = false, sessionId }: { panel?: boolean; sessionId: string }) {
  const navigation = useNavigation<RosterNavigation>();
  const fetcher = useStaffFetcher();
  // Owner, 2026-12-23: nobody books before the studio opens booking.
  const rules = useStudioRules(fetcher);
  const closed = bookingClosure(rules) !== null;
  const now = useMinuteClock();
  // Cross-role decision: only the front desk marks «Llegó».
  const assistant = useStaffRole() === "assistant";
  const tablet = useIsTablet();
  const roster = useClassRoster(sessionId);
  const [adding, setAdding] = useState(false);
  const [booked, setBooked] = useState<string | undefined>(undefined);
  const toast = useTransientNotice(booked, toastMilliseconds, () => setBooked(undefined));

  const session = roster.session.data?.status === 200 ? roster.session.data.data : undefined;
  const header = panel ? null : (
    <BackBar
      onBack={() => navigation.goBack()}
      title={
        // A tablet names the class on its card (E-H12aT, E-H13T).
        session === undefined || tablet
          ? "Clase"
          : `${session.classType.name} · ${startTime(session.startsAt, session.endsAt)}`
      }
    />
  );
  if (roster.session.isPending || roster.roster.isPending) {
    return (
      <>
        {header}
        <LoadingState label="Cargando la clase" />
      </>
    );
  }
  const list = roster.roster.data?.status === 200 ? roster.roster.data.data : undefined;
  if (session === undefined || list === undefined) {
    return (
      <>
        {header}
        <QueryFailure
          label="No pudimos cargar la clase."
          onRetry={() => {
            void roster.session.refetch();
            void roster.roster.refetch();
          }}
        />
      </>
    );
  }

  const day = classDay(session.startsAt, new Date());
  const time = startTime(session.startsAt, session.endsAt);
  const full = session.availableSeats <= 0;
  const openFile = (clientId: string) => {
    if (navigation.getState()?.routeNames.includes("ClientOverview") === true) {
      navigation.navigate("ClientOverview", { clientId });
      return;
    }
    navigation.navigate("ClientsTab", {
      screen: "ClientOverview",
      params: { clientId },
      initial: false,
    });
  };
  const add = async (clientId: string) => {
    try {
      if (full) await roster.api.waitlistForClient(sessionId, clientId);
      else await roster.api.bookForClient(sessionId, clientId);
    } catch (error) {
      if (error instanceof AssistantApiError && error.code === "session_full") {
        await roster.refresh();
      }
      throw error;
    }
    await roster.refresh();
  };
  const waitlistClosed = full && isWaitlistClosed(session.startsAt, now, rules);
  const offersAdd = !closed && !waitlistClosed;
  const addLabel = full ? "Anotar en lista de espera" : "Agregar una clienta";
  const notice = roster.notice;
  // Beside Horario it fills the panel; on its own it is one 560 column.
  const Column = panel ? Fragment : ReviewColumn;

  return (
    <>
      {header}
      <Column>
        <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <Hero
            day={day}
            drawn={assistant}
            panel={panel}
            session={session}
            tablet={tablet}
            time={time}
          />
          {roster.failure === null ? null : (
            <View accessibilityLabel={roster.failure} accessibilityRole="alert">
              <NoticeRow bordered danger message={roster.failure} />
            </View>
          )}
          <BookedRows
            bookings={list.bookings}
            fetcher={fetcher}
            // The server takes an arrival on the day of the class only (E-H12, «Hoy»).
            marking={assistant && day.inSentence === "hoy"}
            onArrival={(booking) => {
              const arrivedAt = booking.arrivedAt ?? null;
              if (arrivedAt === null)
                void roster.markArrived(booking.bookingId, booking.clientName);
              else void roster.undoArrival(booking.bookingId, arrivedAt);
            }}
            onOpen={assistant ? (booking) => openFile(booking.clientId) : undefined}
          />
          <WaitlistRows counted={!assistant} entries={list.waitlist} fetcher={fetcher} />
          {/* E-H12: the Assistant's one outline action; E-H13: a solid add, an outline cancel. */}
          <View style={bodyScroll.end}>
            {waitlistClosed && !closed ? (
              <NoticeRow icon="info" message={waitlistClosedLine} />
            ) : null}
            {assistant ? (
              offersAdd ? (
                <OutlinedButton label={addLabel} onPress={() => setAdding(true)} />
              ) : null
            ) : (
              <>
                {offersAdd ? (
                  <PrimaryButton label={addLabel} onPress={() => setAdding(true)} />
                ) : null}
                <OutlinedButton
                  label="Cancelar esta clase"
                  onPress={() => navigation.navigate("CancelSession", { sessionId })}
                  testID="class-roster-cancel"
                  tone="error"
                />
              </>
            )}
          </View>
        </FootScrollView>
      </Column>
      <AddClientSheets
        klass={{
          classTypeName: session.classType.name,
          full,
          nextPosition: list.waitlist.length + 1,
          startsAt: session.startsAt,
          when: day.inSentence === "hoy" ? `hoy ${time}` : `${day.inSentence}, ${time}`,
        }}
        onAdd={add}
        onClose={() => setAdding(false)}
        onDone={() => {
          setAdding(false);
          if (!full) setBooked(bookedNotice);
        }}
        visible={adding}
      />
      {/* H12a, OQ-18 (a): one line on a phone and a tablet. */}
      {notice === null ? null : (
        <UndoToast
          key={notice.bookingId}
          large
          onAction={() => void roster.undoArrival(notice.bookingId, new Date().toISOString())}
          onExpire={roster.dismissNotice}
          title={`${notice.name} llegó`}
        />
      )}
      {toast === null ? null : <BrandToast brief title={toast} />}
    </>
  );
}

function Hero({
  day,
  drawn,
  panel,
  session,
  tablet,
  time,
}: {
  day: Day;
  /** The front desk's boards (E-H12) draw the class; E-H13 does not. */
  drawn: boolean;
  panel: boolean;
  session: SessionDetailDto;
  tablet: boolean;
  time: string;
}) {
  const booked = Math.max(0, session.capacity - Math.max(0, session.availableSeats));
  const minutes = minutesLabel(session.startsAt, session.endsAt);
  if (!drawn && !panel) {
    // E-H13, E-H13T: the Administrator's compact card, the count beside the day.
    const ends = startTime(session.endsAt, session.endsAt);
    return (
      <ClassSummaryHero
        count={`${booked}/${session.capacity} reservas`}
        detail={`${session.trainerName} · ${tablet ? session.branch.name : minutes}`}
        eyebrow={`${day.eyebrow} · ${tablet ? `${time} – ${ends}` : session.branch.name}`}
        title={tablet ? session.classType.name : undefined}
      />
    );
  }
  return (
    <ClassRosterHero
      booked={booked}
      capacity={session.capacity}
      detail={`${session.trainerName} · ${minutes}`}
      // Phone (E-H12): «Hoy · Achumani», the class in the header. Beside Horario
      // (H12T): «Hoy · 18:00» and the class on the card; alone on a tablet, all three (H12aT).
      eyebrow={
        panel
          ? `${day.eyebrow} · ${time}`
          : tablet
            ? `${day.eyebrow} · ${time} · ${session.branch.name}`
            : `${day.eyebrow} · ${session.branch.name}`
      }
      figureOf={drawn ? session.classType.name : undefined}
      full={session.availableSeats <= 0}
      title={panel || tablet ? session.classType.name : undefined}
      waitlistCount={session.waitlistCount}
    />
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});
