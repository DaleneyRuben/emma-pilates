import { PlainRow } from "../ui/plain-rows";
import {
  getGetAssistantClientOverviewQueryKey,
  getListAssistantClientBookingsQueryKey,
  useGetAssistantClientOverview,
  useGetSession,
  staffRoleLabel,
  formatListDate,
  formatTitleDate,
} from "@pilates/api-contracts";
import {
  formatTimeRange,
  IconRowGroup,
  LoadingState,
  noOpeningDate,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  StaffFace,
  Text,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { FaceRow } from "../ui/face-row";
import { CenteredCard } from "./assistant-layout";
import {
  bookingRefusal,
  bookingRefusalOf,
  planEndsLine,
  waitlistClosedLine,
} from "./booking-refusals";
import { CapacitySummary } from "./capacity-summary";
import { AssistantApiError, createAssistantApi } from "./assistant-api";
import { canBookClass, classesLeftFor, planEndsBefore, planStartsAfter } from "./bookable-classes";
import { ClientBanner } from "./client-banner";
import { noPlanSaleLine } from "./plan-sale-line";
import { useClientBookedSessionIds } from "./client-booked-sessions";
import { useShowClientBookings } from "./show-client-bookings";
import { useBookForClient } from "./use-book-for-client";
import type { ClientContext } from "./client-overview-screen";
import { FootColumnScrollView } from "../ui/foot-column";
import { useMinuteClock } from "../ui/use-minute-clock";
import { isWaitlistClosed } from "./waitlist-closed";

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
  const studioRules = useStudioRules(fetcher);
  const now = useMinuteClock();
  const api = useMemo(() => createAssistantApi(fetcher), [fetcher]);
  const send = useBookForClient(api);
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
  const alreadyBooked = bookingRefusal("active_booking_exists");
  const alreadyWaiting = bookingRefusal("active_waitlist_entry_exists");
  // E-R05: with nothing to book the banner gives no count; the actions say why.
  // Which of her Plans is counted depends on the class's day; one that ends
  // before it still says what it has left (V02-05).
  const startsAt = session.data?.status === 200 ? session.data.data.startsAt : undefined;
  const plans = overview.data?.status === 200 ? overview.data.data.subscription : undefined;
  const left =
    plans !== undefined &&
    startsAt !== undefined &&
    (canBookClass(plans, startsAt) || planEndsBefore(plans, startsAt) !== null)
      ? classesLeftFor(plans, startsAt)
      : undefined;
  const back = (
    <BackBar tabletWidth={640} back="Reservar una clase" onBack={() => navigation.goBack()} />
  );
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
  const inReview = overview.data?.status === 200 && overview.data.data.pendingPayment !== undefined;
  const hasAllowance = canBookClass(view, detail.startsAt);
  const planStartsOn = planStartsAfter(view, detail.startsAt);
  const planEndsOn = planEndsBefore(view, detail.startsAt);
  const waitlistClosed = isWaitlistClosed(detail.startsAt, now, studioRules);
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

  const book = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const booking = await send("booking", detail.id, clientId);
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
      setMessage(bookingRefusalOf(error) ?? fallback);
    } finally {
      setSubmitting(false);
    }
  };

  const joinWaitlist = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      await send("waitlist", detail.id, clientId);
      await refresh();
      setWaitlisted(true);
    } catch (error) {
      if (error instanceof AssistantApiError && error.code === "active_waitlist_entry_exists") {
        setWaitlisted(true);
        return;
      }
      setMessage(bookingRefusalOf(error) ?? fallback);
    } finally {
      setSubmitting(false);
    }
  };

  // The API refuses a second sale while one is in review (audit 5-02) or a Plan waits.
  const nextSale =
    inReview || view?.nextSubscription != null ? null : noOpeningDate(studioRules) ? (
      <NoticeRow icon="info" message={noPlanSaleLine} />
    ) : (
      <OutlinedButton
        label="Registrar pago"
        onPress={() => navigation.navigate("SelectPlan", { clientId, clientName, clientPhoto })}
      />
    );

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
            // Redesign E-R03: the date alone; the time is in its own row.
            when={formatTitleDate(detail.startsAt)}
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
            <PlainRow icon="pin" label={`Sucursal ${detail.branch.name}`} />
            <PlainRow icon="clock" label={formatTimeRange(detail.startsAt, detail.endsAt)} />
          </IconRowGroup>
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          <View style={bodyScroll.end} testID="session-detail-actions">
            {message !== null ? (
              <View accessibilityLabel={message} accessibilityRole="alert">
                <NoticeRow bordered danger message={message} />
              </View>
            ) : null}
            {/* Redesign E-R03–R05: the state or the button alone, no loose lines. */}
            {booked ? (
              <Text style={styles.note} variant="secundario">
                {alreadyBooked}
              </Text>
            ) : planStartsOn !== null && !waitlisted ? (
              <NoticeRow
                icon="info"
                message={`Su plan empieza el ${formatListDate(planStartsOn)}.`}
              />
            ) : planEndsOn !== null && !waitlisted ? (
              <>
                <NoticeRow icon="info" message={planEndsLine(planEndsOn)} />
                {nextSale}
              </>
            ) : full ? (
              waitlisted ? (
                <Text style={styles.note} variant="secundario">
                  {alreadyWaiting}
                </Text>
              ) : waitlistClosed ? (
                <NoticeRow icon="info" message={waitlistClosedLine} />
              ) : (
                <PrimaryButton
                  busy={submitting}
                  label="Anotarla en la lista de espera"
                  onPress={() => void joinWaitlist()}
                  testID="session-join-waitlist"
                />
              )
            ) : hasAllowance ? (
              <PrimaryButton
                busy={submitting}
                label={`Reservar para ${firstName}`}
                onPress={() => void book()}
                testID="session-book"
              />
            ) : view === null ? (
              // Until her file is read nobody knows whether she has classes left.
              readFailed(overview) ? (
                <QueryFailure
                  label="No pudimos cargar a la clienta."
                  onRetry={() => void overview.refetch()}
                  variant="card"
                />
              ) : (
                <LoadingState label="Cargando a la clienta" />
              )
            ) : (
              <>
                {/* 337i/337k (E-R05, E-R05T): one neutral line, no disabled booking. */}
                <NoticeRow icon="info" message={`${firstName} no tiene clases disponibles.`} />
                {nextSale}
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
