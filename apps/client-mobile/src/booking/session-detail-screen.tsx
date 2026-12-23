import {
  getGetCurrentClientSubscriptionQueryKey,
  getGetSessionQueryKey,
  getListUpcomingBookingsQueryKey,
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
  useLoadFailed,
  useStudioRules,
  useWideScreen,
  FootScrollView,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { type ScrollView, StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { useRetryCachedHome } from "../home/retry-cached-home";
import { usePaymentStanding } from "../payments/payment-standing";
import { useResendReceipt } from "../payments/use-resend-receipt";
import { awaitsReceipt } from "../subscription/pause-copy";
import { bookedSubscription, holdsPaidPlan, isGuestPass } from "./booked-subscription";
import { SessionDetailLoading } from "./booking-loading";
import { BlockedFooter, refusalAction } from "./blocked-footer";
import { BookingOffFooter, bookingOffReason } from "./booking-off-footer";
import { FirstClassCard, useIsFirstBooking } from "./first-class-card";
import { FooterNotice } from "./footer-notice";
import { FrozenBookingFooter } from "./frozen-booking-footer";
import { type MoveOffer, OwnBookingFooter } from "./own-booking-footer";
import { PausedBookingFooter } from "./paused-booking-footer";
import { usesLine } from "./session-detail-copy";
import { SessionFacts } from "./session-facts";
import { SessionHero } from "./session-hero";
import { useInSessionPanel } from "./session-panel-context";
import { type DetailNavigation, useSessionActions } from "./use-session-actions";
import { WaitlistFooter } from "./waitlist-footer";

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

export function SessionDetailScreen({
  route,
}: {
  /** `lateCancel`: AFT-017a, opened from «Cancelar reserva» past the deadline. */
  route: { params: { sessionId: string; lateCancel?: boolean } };
}) {
  const navigation = useNavigation<DetailNavigation>();
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  const session = useGetSession(route.params.sessionId, {
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // Offline the class already saved stays, as in Mis reservas; without the
  // error's «Reintentar» it asks again until the server answers.
  const loadFailed = useLoadFailed(session);
  useRetryCachedHome(session.isError && !loadFailed, [
    getGetSessionQueryKey(route.params.sessionId),
  ]);
  const studioRules = useStudioRules(fetcher);
  const scroller = useRef<ScrollView>(null);
  // AFT-017a: asked for once, until she closes or answers the late sheet.
  const [lateAsked, setLateAsked] = useState(route.params.lateCancel === true);
  const ownBookingId =
    session.data?.status === 200 && session.data.data.yourBooking?.relation === "this_class"
      ? session.data.data.yourBooking.bookingId
      : undefined;
  const firstBooking = useIsFirstBooking(ownBookingId);
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const { pending: paymentPending, standing } = usePaymentStanding(fetcher);
  const resendReceipt = useResendReceipt();
  const actions = useSessionActions(
    navigation,
    session.refetch,
    route.params.sessionId,
    subscription.data,
  );
  const { book, forcedFull, joinWaitlist, message, submitting, waitlisted } = actions;
  // Tester (iPad, PR 455): beside Reservar's list the panel gets no focus
  // back, so a refusal holds only while her plan reads the same; a new read
  // that changed it (classes given back, a plan bought) lets the class decide.
  const refusal =
    actions.refusal !== null && actions.refusal.plan === subscription.data ? actions.refusal : null;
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

  if (session.isPending && !loadFailed) {
    return (
      <Screen {...screenProps}>
        {header}
        <SessionDetailLoading />
      </Screen>
    );
  }

  if (loadFailed || session.data?.status !== 200) {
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
  // Follow-up 331 (C6): the server refuses a Booking or a waitlist entry
  // while an observed payment holds the Plan.
  const pause = hasPlan ? view.pause : undefined;
  const paidPlan = view === null ? undefined : holdsPaidPlan(view) || nextCovers;
  // C04z4, C04k6: the class falls on her Guest Pass, before any Plan bought over it.
  const guestClass =
    view !== null &&
    !holdsPaidPlan(view) &&
    isGuestPass(view.subscription ?? null) &&
    (next == null || classDay < next.startsOn);
  // Follow-up 337h (owner): a class she cannot book drops the cancel row.
  const ownBooking = detail.yourBooking ?? null;
  // Idea 14: only a move the server takes is offered. It refuses every one while
  // a payment holds the Plan or a Freeze covers the day; a guest keeps her sheet.
  const move: MoveOffer | null =
    ownBooking?.relation !== "this_class" ||
    view === null ||
    view.pause != null ||
    frozenOnClassDay ||
    guestClass
      ? null
      : {
          booking: {
            bookingId: ownBooking.bookingId,
            classTypeName: detail.classType.name,
            endsAt: detail.endsAt,
            sessionId: detail.id,
            startsAt: detail.startsAt,
            trainerName: detail.trainerName,
          },
          movable: (subscriptionId) => {
            const holder = bookedSubscription(view, subscriptionId);
            return holder !== null && !isGuestPass(holder);
          },
          onOpen: (booking) => navigation.navigate("Reschedule", { booking }),
        };
  const blocked =
    ownBooking === null
      ? refusal !== null ||
        (pause !== undefined
          ? !awaitsReceipt(pause)
          : frozenOnClassDay ||
            (full
              ? !waitlisted && !waitlistOpen
              : !hasAllowance &&
                !paymentPending &&
                bookingOffReason(standing, hasPlan) !== "no_plan"))
      : ownBooking.relation === "overlapping";
  // A paid Plan covering the day books first (owner, 2026-11-28). C04u keeps
  // the guest line; C04t (OQ-5) only the last class; C04 nothing else.
  const usesNote = nextCovers
    ? usesLine(next)
    : view?.subscription?.guestPass?.usedClassStartsAt === null
      ? "Es tu clase gratis de invitada"
      : usesLine(view?.subscription ?? null);

  return (
    <Screen {...screenProps}>
      {header}
      <FootScrollView
        contentContainerStyle={[styles.content, (inPanel || wide) && styles.contentWide]}
        ref={scroller}
        testID="session-detail-scroll"
      >
        <SessionHero detail={detail} showDay={!inPanel} waitlisted={waitlisted} />
        <SessionFacts
          aboveCard={firstBooking && pause === undefined}
          booked={ownBooking?.relation === "this_class"}
          canBook={hasAllowance}
          // A class she cannot book has nothing to cancel (FIX-082, follow-up 337h).
          cancellationWindowMinutes={blocked ? undefined : studioRules?.cancellationWindowMinutes}
          detail={detail}
          full={full}
          guest={guestClass}
          hideBranch={inPanel}
          // AFT-016: the class returns to a paid Plan, the one in force or the next one.
          paidPlan={paidPlan}
        />
        {pause === undefined ? null : (
          // C6: the aviso strip with the calendar, in bold.
          <NoticeRow
            icon="calendar"
            message="Tienes un pago por regularizar"
            strong
            testID="session-pause-notice"
          />
        )}
        {firstBooking ? (
          <FirstClassCard
            onOpenGuide={() =>
              navigation.navigate("ProfileTab", { screen: "StudioRules", initial: false })
            }
          />
        ) : null}
        {detail.classType.description.length === 0 ? null : (
          <View style={styles.aboutCard} testID="session-about">
            <Text accessibilityRole="header" variant="titulo-fila">
              Sobre la clase
            </Text>
            <Text variant="cuerpo">{detail.classType.description}</Text>
          </View>
        )}
        {/* Redesign C04 (rule 27): the action and its line end the content. */}
        <View style={styles.actions} testID="session-footer">
          {message !== null ? <FooterNotice>{message}</FooterNotice> : null}
          {detail.yourBooking != null ? (
            <OwnBookingFooter
              booking={detail.yourBooking}
              cancellationWindowMinutes={studioRules?.cancellationWindowMinutes}
              // C04z4: a class her Guest Pass holds, with no paid Plan behind it.
              guest={guestClass}
              move={move}
              onLateHandled={() => setLateAsked(false)}
              openLateCancel={lateAsked}
              onCancelled={() =>
                Promise.all([
                  session.refetch(),
                  queryClient.invalidateQueries({
                    queryKey: getGetCurrentClientSubscriptionQueryKey(),
                  }),
                  queryClient.invalidateQueries({ queryKey: getListUpcomingBookingsQueryKey() }),
                ])
              }
              // C04p7: her failed cancellation ends the class, under the bar until it scrolls.
              onFailureShown={() => scroller.current?.scrollToEnd({ animated: true })}
              onOpenBooking={() => navigation.navigate("Bookings", { screen: "MyBookings" })}
            />
          ) : refusal !== null ? (
            <BlockedFooter
              action={refusalAction(refusal.code, {
                anotherClass: () => navigation.goBack(),
                myBookings: () => navigation.navigate("Bookings", { screen: "MyBookings" }),
                plans: () => navigation.navigate("Plans"),
              })}
              reason={refusal.reason}
            />
          ) : pause !== undefined ? (
            <PausedBookingFooter
              onRegularize={() => navigation.navigate("RegularizePayment")}
              pause={pause}
            />
          ) : frozenOnClassDay && view?.freeze != null ? (
            <FrozenBookingFooter
              endsOn={view.freeze.endsOn}
              onOtherDay={() => navigation.goBack()}
            />
          ) : full ? (
            <WaitlistFooter
              canLeave={actions.canLeaveWaitlist}
              onJoin={() => void joinWaitlist(detail)}
              onLeave={() => void actions.leaveWaitlist()}
              open={waitlistOpen}
              submitting={submitting}
              waitlisted={waitlisted}
            />
          ) : hasAllowance ? (
            <>
              <PrimaryButton
                busy={submitting}
                label="Reservar esta clase"
                onPress={() => void book(detail)}
                testID="session-book"
              />
              {usesNote === null ? null : (
                <Text style={styles.centered} variant="secundario">
                  {usesNote}
                </Text>
              )}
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
              guestPassUsed={guestClass}
              reason={bookingOffReason(standing, hasPlan)}
            />
          )}
        </View>
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Audit CC-06 (C04 sobre-la-clase): padding 10/14, gap 4.
  aboutCard: {
    ...surfaces.card,
    // C04 (1.7.0): flush, with the facts' last line as the one between them.
    borderTopWidth: 0,
    gap: spacing.xs,
    paddingHorizontal: 0,
    paddingVertical: spacing.md,
  },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  centered: { textAlign: "center" },
  content: { gap: spacing.sm, paddingBottom: spacing.lg, paddingTop: spacing.xxs },
  contentWide: { gap: spacing.md },
  panelScreen: { gap: spacing.md, padding: spacing.xl, paddingBottom: 0 },
  screen: { gap: spacing.md, paddingBottom: 0 },
  screenPhone: { gap: spacing.smd },
});
