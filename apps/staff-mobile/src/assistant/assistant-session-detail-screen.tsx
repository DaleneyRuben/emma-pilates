import {
  getGetAssistantClientOverviewQueryKey,
  getListAssistantClientBookingsQueryKey,
  useGetAssistantClientOverview,
  useGetSession,
  staffRoleLabel,
  formatListDate,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  formatSessionMinutes,
  formatTimeRange,
  IconRow,
  IconRowGroup,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  StaffFace,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { FaceRow } from "../ui/face-row";
import { dayHeading } from "../ui/session-time";
import { CenteredCard } from "./assistant-layout";
import { CapacitySummary } from "./capacity-summary";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import { canBookFor, classesLeftLabel } from "./bookable-classes";
import { ClientBanner } from "./client-banner";
import { useClientBookedSessionIds } from "./client-booked-sessions";
import { useShowClientBookings } from "./show-client-bookings";
import type { ClientContext } from "./client-overview-screen";
import { FootColumnScrollView } from "../ui/foot-column";

export type ConfirmedBooking = {
  bookingId: string;
  classTypeName: string;
  startsAt: string;
  endsAt: string;
};

type DetailNavigation = {
  goBack: () => void;
  navigate: (screen: "SelectPlan", params: ClientContext) => void;
};

const bookingProblems: Record<string, string> = {
  booking_overlap: "La clienta ya tiene una reserva a esa hora.",
  active_booking_exists: "La clienta ya tiene una reserva en esta clase.",
  active_waitlist_entry_exists: "La clienta ya está en la lista de espera.",
  no_eligible_subscription: "La clienta no tiene clases disponibles en su plan.",
  booking_access_denied: "Solo puedes reservar en tus sucursales.",
  booking_window_exceeded: "Esa clase todavía no abre para reservar.",
};

const fallback = "No pudimos completar la reserva. Inténtalo de nuevo.";

export function AssistantSessionDetailScreen({
  route,
}: {
  route: { params: ClientContext & { sessionId: string } };
}) {
  const { clientId, clientName, clientPhoto, sessionId } = route.params;
  const showClientBookings = useShowClientBookings();
  const navigation = useNavigation<DetailNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const session = useGetSession(sessionId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const overview = useGetAssistantClientOverview(clientId, { fetcher });
  const bookedSessionIds = useClientBookedSessionIds(clientId);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [forcedFull, setForcedFull] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);

  const firstName = clientName.trim().split(/\s+/)[0] ?? clientName;
  const left =
    overview.data?.status === 200
      ? classesLeftLabel(overview.data.data.subscription.subscription)
      : undefined;
  const back = <BackBar back="Reservar una clase" onBack={() => navigation.goBack()} />;
  const banner = (
    <ClientBanner
      action="Reservando para"
      clientName={clientName}
      clientPhoto={clientPhoto}
      detail={left}
    />
  );

  if (session.isPending) {
    return (
      <Screen style={[styles.screen, styles.gapped]}>
        {back}
        {banner}
        <LoadingState label="Cargando clase" />
      </Screen>
    );
  }
  if (session.isError || session.data.status !== 200) {
    return (
      <Screen style={[styles.screen, styles.gapped]}>
        {back}
        {banner}
        <QueryFailure label="No pudimos cargar la clase." onRetry={() => void session.refetch()} />
      </Screen>
    );
  }

  const detail = session.data.data;
  const view = overview.data?.status === 200 ? overview.data.data.subscription : null;
  const hasAllowance = canBookFor(view);
  const full = forcedFull || detail.availableSeats === 0;
  const booked = bookedSessionIds.has(detail.id);

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({
        queryKey: getGetAssistantClientOverviewQueryKey(clientId),
      }),
      queryClient.invalidateQueries({
        queryKey: getListAssistantClientBookingsQueryKey(clientId),
      }),
    ]);

  const describe = (error: unknown): string => {
    if (error instanceof AssistantApiError && error.code === "booking_during_freeze") {
      const date =
        error.detail === null ? null : /until (\d{4}-\d{2}-\d{2})$/.exec(error.detail)?.[1];
      if (date !== undefined && date !== null) {
        return `Tu plan está congelado hasta el ${formatListDate(date)}.`;
      }
    }
    if (error instanceof AssistantApiError && error.code === "booking_before_start_date") {
      const date = error.detail === null ? null : /: (\d{4}-\d{2}-\d{2})$/.exec(error.detail)?.[1];
      if (date !== undefined && date !== null) {
        return `Podrás reservar a partir del ${formatListDate(date)}.`;
      }
    }
    const code = error instanceof AssistantApiError ? error.code : null;
    return (code !== null ? bookingProblems[code] : undefined) ?? fallback;
  };

  const book = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const booking = await api.bookForClient(detail.id, clientId);
      await refresh();
      showClientBookings({
        clientId,
        clientName,
        clientPhoto,
        confirmed: {
          bookingId: booking.id,
          classTypeName: detail.classType.name,
          startsAt: detail.startsAt,
          endsAt: detail.endsAt,
        },
      });
    } catch (error) {
      if (error instanceof AssistantApiError && error.code === "session_full") {
        setForcedFull(true);
        return;
      }
      setMessage(describe(error));
    } finally {
      setSubmitting(false);
    }
  };

  const joinWaitlist = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      await api.waitlistForClient(detail.id, clientId);
      await refresh();
      setWaitlisted(true);
    } catch (error) {
      if (error instanceof AssistantApiError && error.code === "active_waitlist_entry_exists") {
        setWaitlisted(true);
        return;
      }
      setMessage(describe(error));
    } finally {
      setSubmitting(false);
    }
  };

  // E-R03: the band stays put; the class and its actions scroll under it.
  return (
    <Screen style={styles.screen}>
      {/* E-R03T: the header keeps the page margin; only the class is centred. */}
      {back}
      <CenteredCard maxWidth={640} reachesFoot style={styles.column}>
        <FootColumnScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          {banner}
          <CapacitySummary
            availableSeats={detail.availableSeats}
            capacity={detail.capacity}
            full={full}
            title={detail.classType.name}
            waitlistCount={detail.waitlistCount}
            when={`${dayHeading(boliviaCivilDate(new Date(detail.startsAt)))} · ${formatTimeRange(detail.startsAt, detail.endsAt).split(" – ")[0]}`}
          />
          <IconRowGroup>
            <FaceRow
              face={
                <StaffFace
                  fetcher={fetcher}
                  name={detail.trainerName}
                  photo={detail.trainerPhoto}
                  size={40}
                />
              }
              label={detail.trainerName}
              testID="session-trainer-row"
              value={staffRoleLabel("trainer", detail.trainerGender)}
            />
            <IconRow icon="pin" label={`Sucursal ${detail.branch.name}`} />
            <IconRow
              icon="clock"
              label={formatTimeRange(detail.startsAt, detail.endsAt)}
              value={formatSessionMinutes(detail.startsAt, detail.endsAt)}
            />
          </IconRowGroup>
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          <View style={bodyScroll.end} testID="session-detail-actions">
            {message !== null ? (
              <View accessibilityLabel={message} accessibilityRole="alert">
                <NoticeRow bordered message={message} />
              </View>
            ) : null}
            {booked ? (
              <Text style={styles.note} variant="secundario">
                La clienta ya tiene esta clase reservada.
              </Text>
            ) : full ? (
              waitlisted ? (
                <Text style={styles.note} variant="secundario">
                  La clienta ya está en la lista de espera.
                </Text>
              ) : (
                <>
                  <Text style={styles.note} variant="secundario">
                    {`Si se libera un lugar, le avisamos a ${firstName}.`}
                  </Text>
                  <PrimaryButton
                    busy={submitting}
                    label="Anotarla en la lista de espera"
                    onPress={() => void joinWaitlist()}
                    testID="session-join-waitlist"
                  />
                </>
              )
            ) : hasAllowance ? (
              <>
                {/* Audit E4 (E37): after a rejection only its notice speaks. */}
                {message === null ? (
                  <Text style={styles.note} variant="secundario">
                    Se descuenta 1 clase de su plan. Le avisamos por notificación.
                  </Text>
                ) : null}
                <PrimaryButton
                  busy={submitting}
                  label={`Reservar para ${firstName}`}
                  onPress={() => void book()}
                  testID="session-book"
                />
              </>
            ) : (
              <>
                <PrimaryButton disabled label={`Reservar para ${firstName}`} />
                <Text style={styles.note} variant="secundario">
                  La clienta no tiene clases disponibles en su plan.
                </Text>
                <TextButton
                  label="Registrar pago"
                  onPress={() =>
                    navigation.navigate("SelectPlan", { clientId, clientName, clientPhoto })
                  }
                />
              </>
            )}
          </View>
        </FootColumnScrollView>
      </CenteredCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { gap: 0 },
  gapped: { gap: spacing.md },
  note: { textAlign: "center" },
  screen: { paddingHorizontal: spacing.lg },
});
