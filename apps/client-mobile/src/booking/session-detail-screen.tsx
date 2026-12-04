import {
  createBooking,
  getGetCurrentClientSubscriptionQueryKey,
  getGetSessionQueryKey,
  getListSessionAvailabilityQueryKey,
  getListUpcomingBookingsQueryKey,
  joinSessionWaitlist,
  useGetCurrentClientSubscription,
  useGetSession,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  isInsideCancellationWindow,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenHeader,
  ScreenTopBar,
  spacing,
  surfaces,
  Text,
  usePushNotifications,
  useStudioRules,
  useWideScreen,
} from "@pilates/mobile-core";
import { weekNoticeLine } from "./browse-week-notice";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { usePaymentStanding } from "../payments/payment-standing";
import { useResendReceipt } from "../payments/use-resend-receipt";
import { SessionDetailLoading } from "./booking-loading";
import { BookingOffFooter, bookingOffReason } from "./booking-off-footer";
import { FooterNotice } from "./footer-notice";
import { FrozenBookingFooter } from "./frozen-booking-footer";
import { OwnBookingFooter } from "./own-booking-footer";
import { problemMessage, usesLine } from "./session-detail-copy";
import { SessionFacts } from "./session-facts";
import { SessionHero } from "./session-hero";
import { useInSessionPanel } from "./session-panel-context";
import { WeeklyCapFooter, weeklyCapReached } from "./weekly-cap-footer";

export type ConfirmedBooking = {
  bookingId: string;
  classTypeName: string;
  startsAt: string;
  endsAt: string;
  /** The Subscription the Booking consumed, from the API (FIX-019). */
  subscriptionId?: string;
  /** FIX-090: a Reschedule moved her Booking; the toast says so. */
  rescheduled?: boolean;
};

type DetailNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Plans" | "PaymentStatus"): void;
    (
      screen: "Bookings",
      params: { screen: "MyBookings"; params?: { confirmed: ConfirmedBooking } },
    ): void;
  };
};

export function SessionDetailScreen({ route }: { route: { params: { sessionId: string } } }) {
  const navigation = useNavigation<DetailNavigation>();
  const fetcher = useClientFetcher();
  const { offerPermission: offerPushPermission } = usePushNotifications();
  const queryClient = useQueryClient();
  const session = useGetSession(route.params.sessionId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const studioRules = useStudioRules(fetcher);
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const { pending: paymentPending, standing } = usePaymentStanding(fetcher);
  const resendReceipt = useResendReceipt();
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [forcedFull, setForcedFull] = useState(false);
  const [waitlisted, setWaitlisted] = useState(false);
  // 03T: beside Reservar's list the class has no header of its own, and the
  // panel keeps its own 24 pt padding and footer.
  const inPanel = useInSessionPanel();
  // C04 spaces the phone column's blocks 8 pt apart; 04T's panel keeps 12.
  const wide = useWideScreen();
  // Audit (rule 1): «‹ Reservar» or «‹ Mis reservas», by where the class opened from.
  const backLabel = useBackLabel();
  // C04: on the phone the hero stands 8 pt under the back control (6 + the
  // scroll's 2 pt top room), as the column's other blocks do.
  const screenProps = inPanel
    ? { edges: [] as const, style: [styles.screen, styles.panelScreen] }
    : { style: [styles.screen, !wide && styles.screenPhone], testID: "session-detail-screen" };

  // Until the class is known the header says «Clase»; then C4 A's block names
  // it, so the header is only the arrow (FIX-089: never the screen before).
  const header = inPanel ? null : session.data?.status === 200 ? (
    <ScreenHeader
      backLabel={backLabel}
      fullBleed
      inset
      onBack={() => navigation.goBack()}
      testID="screen-top-bar"
    />
  ) : (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Clase"
    />
  );

  if (session.isPending) {
    return (
      <Screen {...screenProps}>
        {header}
        <SessionDetailLoading />
      </Screen>
    );
  }

  if (session.isError || session.data.status !== 200) {
    return (
      <Screen {...screenProps}>
        {header}
        <QueryFailure label="No pudimos cargar la clase." onRetry={() => void session.refetch()} />
      </Screen>
    );
  }

  const detail = session.data.data;
  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  const hasPlan =
    view !== null &&
    (view.status === "active" || view.status === "expiring_soon") &&
    view.subscription !== null &&
    view.subscription !== undefined;
  // A spent Guest Pass covers no other class (walkthrough n.º 57).
  const spentGuestPass = (view?.subscription?.guestPass?.usedClassStartsAt ?? null) !== null;
  // The Plan bought after it covers a class from its start, as the server
  // books against the Subscription that covers the class's day.
  const next = view?.nextSubscription;
  const nextCovers =
    next != null &&
    next.remainingClassAllowance > 0 &&
    boliviaCivilDate(new Date(detail.startsAt)) >= next.startsOn;
  const hasAllowance =
    hasPlan &&
    (nextCovers ||
      (!spentGuestPass &&
        ((view.subscription?.remainingClassAllowance ?? 0) > 0 ||
          (view.subscription?.extraClassesLine ?? null) !== null)));
  const full = forcedFull || detail.availableSeats === 0;
  // Joining inside the window is refused (the server answers 403), so the
  // offer stays hidden until the window length is known and still open.
  const waitlistOpen =
    studioRules !== undefined &&
    !isInsideCancellationWindow(detail.startsAt, new Date(), studioRules.cancellationWindowMinutes);
  // Walkthrough finding 53 (owner 2026-11-08): the server refuses a Booking
  // or a waitlist entry inside an approved Freeze, so say it before the tap.
  const classDay = boliviaCivilDate(new Date(detail.startsAt));
  const frozenOnClassDay =
    view?.freeze?.state === "approved" &&
    classDay >= view.freeze.startsOn &&
    classDay <= view.freeze.endsOn;
  // C04r: the week's classes used, with no extra class to spend.
  const capReached =
    hasAllowance &&
    weeklyCapReached(detail.classesLeftThisWeek, nextCovers ? next : view?.subscription);
  // A frozen day books nothing, so the week's count says nothing (FIX-082),
  // and a used week says it in the footer instead (C04r).
  // At 0 the week is either used (C04r says so) or an extra class books it
  // (test session: «Te quedan 0» beside an active button), so 0 says nothing.
  const classesLeftLine =
    frozenOnClassDay || capReached || detail.classesLeftThisWeek === 0
      ? null
      : // E5: a class in another week says «Esa semana…», as Reservar does.
        weekNoticeLine(detail.classesLeftThisWeek, classDay, boliviaCivilDate(new Date()));

  const book = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await createBooking(
        detail.id,
        {},
        {
          headers: {
            "Content-Type": "application/json",
            "idempotency-key": randomUUID(),
          },
        },
        fetcher,
      );

      if (response.status === 201) {
        // Item 6: the class, its seats and the week's count read again too,
        // so the class detail never offers it a second time.
        void queryClient.invalidateQueries({ queryKey: getGetSessionQueryKey(detail.id) });
        void queryClient.invalidateQueries({ queryKey: getListSessionAvailabilityQueryKey() });
        await queryClient.invalidateQueries({
          queryKey: getGetCurrentClientSubscriptionQueryKey(),
        });
        offerPushPermission();
        navigation.navigate("Bookings", {
          screen: "MyBookings",
          params: {
            confirmed: {
              bookingId: response.data.id,
              classTypeName: detail.classType.name,
              startsAt: detail.startsAt,
              endsAt: detail.endsAt,
              subscriptionId: response.data.subscriptionId,
            },
          },
        });
        return;
      }

      const code = (response.data as { code?: string }).code;
      if (code === "session_full") {
        setForcedFull(true);
        return;
      }
      setMessage(
        problemMessage(response.data) ?? "No pudimos completar la reserva. Inténtalo de nuevo.",
      );
    } catch {
      setMessage("No pudimos completar la reserva. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  const joinWaitlist = async () => {
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await joinSessionWaitlist(
        detail.id,
        {},
        {
          headers: {
            "Content-Type": "application/json",
            "idempotency-key": randomUUID(),
          },
        },
        fetcher,
      );

      if (response.status === 201) {
        setWaitlisted(true);
        offerPushPermission();
        return;
      }
      const refusal = (response.data as { code?: string }).code;
      if (refusal === "active_waitlist_entry_exists") {
        setWaitlisted(true);
        return;
      }
      // E6: a place freed up; read the class again so it offers the booking.
      if (refusal === "session_has_capacity") {
        setForcedFull(false);
        void session.refetch();
      }
      setMessage(
        problemMessage(response.data) ??
          "No pudimos anotarte en la lista de espera. Inténtalo de nuevo.",
      );
    } catch {
      setMessage("No pudimos anotarte en la lista de espera. Inténtalo de nuevo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Screen {...screenProps}>
      {header}
      <ScrollView
        contentContainerStyle={[styles.content, (inPanel || wide) && styles.contentWide]}
        testID="session-detail-scroll"
      >
        <SessionHero detail={detail} quiet={frozenOnClassDay} />
        <SessionFacts
          // A frozen day books nothing, so there is nothing to cancel (FIX-082).
          cancellationWindowMinutes={
            frozenOnClassDay ? undefined : studioRules?.cancellationWindowMinutes
          }
          detail={detail}
          full={full}
          waitlistOpen={waitlistOpen}
        />
        {classesLeftLine === null ? null : (
          // C04: the kit's white aviso strip with the calendar, as on Reservar.
          <NoticeRow
            icon="calendar"
            message={classesLeftLine}
            strong
            testID="session-week-notice"
          />
        )}
        {detail.classType.description.length === 0 ? null : (
          <View style={styles.aboutCard} testID="session-about">
            <Text accessibilityRole="header" variant="titulo-fila">
              Sobre la clase
            </Text>
            <Text variant="compacto">{detail.classType.description}</Text>
          </View>
        )}
        {/* Redesign C04 (rule 27): the action and its line end the content. */}
        <View style={styles.actions} testID="session-footer">
          {message !== null ? <FooterNotice>{message}</FooterNotice> : null}
          {detail.yourBooking != null ? (
            <OwnBookingFooter
              booking={detail.yourBooking}
              cancellationWindowMinutes={studioRules?.cancellationWindowMinutes}
              onCancelled={() =>
                Promise.all([
                  session.refetch(),
                  queryClient.invalidateQueries({
                    queryKey: getGetCurrentClientSubscriptionQueryKey(),
                  }),
                  queryClient.invalidateQueries({ queryKey: getListUpcomingBookingsQueryKey() }),
                ])
              }
              onOpenBooking={() => navigation.navigate("Bookings", { screen: "MyBookings" })}
            />
          ) : frozenOnClassDay && view?.freeze != null ? (
            <FrozenBookingFooter
              endsOn={view.freeze.endsOn}
              onOtherDay={() => navigation.goBack()}
              startsOn={view.freeze.startsOn}
            />
          ) : capReached ? (
            <WeeklyCapFooter classDay={classDay} />
          ) : full ? (
            waitlisted ? (
              <Text style={[styles.status, styles.statusTall]} variant="titulo-fila">
                Ya estás en la lista de espera.
              </Text>
            ) : !waitlistOpen ? (
              <Text style={styles.status} variant="titulo-fila">
                Falta poco para la clase, así que la lista de espera ya cerró.
              </Text>
            ) : (
              <>
                <Text style={styles.centered} variant="secundario">
                  La lista de espera no usa clases de tu plan
                </Text>
                <PrimaryButton
                  busy={submitting}
                  label="Unirme a la lista de espera"
                  onPress={() => void joinWaitlist()}
                  testID="session-join-waitlist"
                />
              </>
            )
          ) : hasAllowance ? (
            <>
              <PrimaryButton
                busy={submitting}
                label="Reservar esta clase"
                onPress={() => void book()}
                testID="session-book"
              />
              <Text style={styles.centered} variant="secundario">
                {/* A paid Plan covering the day books first (owner, 2026-11-28). */}
                {nextCovers
                  ? usesLine(next)
                  : view?.subscription?.guestPass?.usedClassStartsAt === null
                    ? "Es tu clase gratis de invitada"
                    : usesLine(view?.subscription ?? null)}
              </Text>
            </>
          ) : paymentPending ? (
            // The reason waits for the Payment, so «Necesitas un plan» never
            // flashes for a Client whose receipt is in review.
            <PrimaryButton disabled label="Reservar esta clase" />
          ) : (
            <BookingOffFooter
              busy={resendReceipt.busy}
              error={resendReceipt.error}
              onAction={() => {
                if (standing.kind === "in_review") navigation.navigate("PaymentStatus");
                else if (standing.kind === "rejected") void resendReceipt.resend(standing.payment);
                else navigation.navigate("Plans");
              }}
              reason={bookingOffReason(standing, hasPlan)}
            />
          )}
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Audit CC-06 (C04 sobre-la-clase): padding 10/14, gap 4.
  aboutCard: {
    ...surfaces.card,
    gap: spacing.xs,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  centered: { textAlign: "center" },
  content: { gap: spacing.sm, paddingBottom: spacing.lg, paddingTop: spacing.xxs },
  contentWide: { gap: spacing.md },
  panelScreen: { gap: spacing.md, padding: spacing.xl, paddingBottom: 0 },
  screen: { gap: spacing.md, paddingBottom: 0 },
  screenPhone: { gap: spacing.smd },
  status: { paddingVertical: spacing.sm, textAlign: "center" },
  statusTall: { paddingVertical: spacing.md },
});
