import {
  getGetCurrentClientSubscriptionQueryKey,
  getGetSessionQueryKey,
  getListUpcomingBookingsQueryKey,
  useGetCurrentClientSubscription,
  useGetSession,
} from "@pilates/api-contracts";
import {
  isInsideCancellationWindow,
  NoticeRow,
  planToStart,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenHeader,
  ScreenTopBar,
  spacing,
  surfaces,
  TabletColumn,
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
import { SessionDetailLoading } from "./booking-loading";
import { BlockedFooter, refusalAction } from "./blocked-footer";
import { BookingOffFooter, bookingOffReason } from "./booking-off-footer";
import { classCover } from "./class-cover";
import { FirstClassCard, useIsFirstBooking } from "./first-class-card";
import { FooterNotice } from "./footer-notice";
import { FrozenBookingFooter } from "./frozen-booking-footer";
import { moveOffer } from "./move-offer";
import { OwnBookingFooter } from "./own-booking-footer";
import { PausedBookingFooter } from "./paused-booking-footer";
import { planStartsLine } from "./session-detail-copy";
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
  /** Her first class: the welcome sheet takes the place of the notice. */
  firstClass?: boolean;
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
  const payment = usePaymentStanding(fetcher);
  const { pending: paymentPending, standing } = payment;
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

  // C4 A's block names the class, so the header is only the arrow, while it
  // loads too: a title there moved the card when the class came (C04a). Only a
  // class that could not be read needs «Clase» (FIX-089).
  const loading = session.isPending && !loadFailed;
  const header = inPanel ? null : loading || session.data?.status === 200 ? (
    <ScreenHeader
      backLabel={backLabel}
      fullBleed
      inset
      onBack={() => navigation.goBack()}
      tabletWidth={520}
      testID="screen-top-bar"
    />
  ) : (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      tabletWidth={520}
      title="Clase"
    />
  );

  if (loading) {
    return (
      <Screen {...screenProps}>
        {header}
        <View style={styles.content} testID="session-detail-loading">
          <SessionDetailLoading />
        </View>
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
  // Audit 1.7.0, cause A: a Plan or a Payment that could not be read is not
  // «no Plan», which sent a Client with one to buy another.
  const planFailed = subscription.isError && subscription.data?.status !== 200;
  const retryPlan = () => {
    if (planFailed) void subscription.refetch();
    if (payment.failed) void payment.query.refetch();
  };
  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  const cover = classCover(view, detail.startsAt);
  const { classDay, guestClass, hasAllowance, hasPlan, pausedUntil, planEnd, usesNote } = cover;
  const frozenOnClassDay = pausedUntil !== null;
  const full = forcedFull || detail.availableSeats === 0;
  // Joining inside the window is refused (the server answers 403), so the
  // offer stays hidden until the window length is known and still open.
  const waitlistOpen =
    studioRules !== undefined &&
    !isInsideCancellationWindow(detail.startsAt, new Date(), studioRules.cancellationWindowMinutes);
  // Joining needs an active Plan (CONTEXT.md, Waitlist): without one a full
  // class says what any other class says (C04c, C04e).
  const forWaitlist =
    full && (waitlisted || !waitlistOpen || view === null || (hasPlan && planEnd === null));
  // Follow-up 331 (C6): the server refuses a Booking or a waitlist entry
  // while an observed payment holds the Plan.
  const pause = hasPlan ? view?.pause : undefined;
  // Follow-up 337h (owner): a class she cannot book drops the cancel row.
  const ownBooking = detail.yourBooking ?? null;
  const move = moveOffer({
    detail,
    frozen: frozenOnClassDay,
    guest: guestClass,
    onOpen: (booking) => navigation.navigate("Reschedule", { booking }),
    view,
  });
  // Board I1-clase-antes: a class before her Plan starts is not covered by it.
  const ahead = planToStart(view);
  // Between her Plan's end and the next one she paid, that one's start is the answer (V02-05).
  const startsOn = ahead?.startsOn ?? planEnd?.nextStartsOn ?? null;
  const beforePlan = startsOn !== null && !waitlisted && classDay < startsOn;
  const blocked =
    ownBooking === null
      ? refusal !== null ||
        beforePlan ||
        (pause !== undefined
          ? !awaitsReceipt(pause)
          : frozenOnClassDay ||
            (forWaitlist
              ? !waitlisted && !waitlistOpen
              : !hasAllowance &&
                !paymentPending &&
                bookingOffReason(standing, hasPlan) !== "no_plan"))
      : ownBooking.relation === "overlapping";
  return (
    <Screen {...screenProps}>
      {header}
      <FootScrollView
        contentContainerStyle={styles.content}
        ref={scroller}
        testID="session-detail-scroll"
      >
        {/* R02: on a tablet the class and its button in one centred column. */}
        <TabletColumn
          gap={spacing.md}
          phoneGap={spacing.sm}
          testID="session-detail-column"
          width={520}
        >
          <SessionHero detail={detail} showDay={!inPanel} waitlisted={waitlisted} />
          <SessionFacts
            booked={ownBooking?.relation === "this_class"}
            canBook={hasAllowance}
            // A class she cannot book has nothing to cancel (FIX-082, follow-up 337h).
            cancellationWindowMinutes={blocked ? undefined : studioRules?.cancellationWindowMinutes}
            detail={detail}
            full={full}
            guest={guestClass}
            hideBranch={inPanel}
            // AFT-016: the class returns to a paid Plan, the one in force or the next one.
            paidPlan={cover.paidPlan}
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
            {actions.notice !== null && ownBooking !== null ? (
              <NoticeRow icon="info" message={actions.notice} testID="session-place-notice" />
            ) : null}
            {detail.yourBooking != null ? (
              <OwnBookingFooter
                booking={detail.yourBooking}
                cancellationWindowMinutes={studioRules?.cancellationWindowMinutes}
                // C04z4: a class her Guest Pass holds, with no paid Plan behind it.
                guest={guestClass}
                move={move}
                onLateHandled={() => setLateAsked(false)}
                openLateCancel={lateAsked}
                onCancelled={() => {
                  actions.startOver();
                  return Promise.all([
                    session.refetch(),
                    queryClient.invalidateQueries({
                      queryKey: getGetCurrentClientSubscriptionQueryKey(),
                    }),
                    queryClient.invalidateQueries({ queryKey: getListUpcomingBookingsQueryKey() }),
                  ]);
                }}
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
            ) : beforePlan ? (
              <BlockedFooter reason={planStartsLine(startsOn)} />
            ) : pausedUntil !== null ? (
              <FrozenBookingFooter endsOn={pausedUntil} onOtherDay={() => navigation.goBack()} />
            ) : forWaitlist ? (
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
            ) : planFailed || (!hasPlan && payment.failed) ? (
              <QueryFailure
                label="No pudimos cargar tu plan."
                onRetry={retryPlan}
                variant="flush"
              />
            ) : paymentPending || view === null ? (
              // The reason waits for the Plan and the Payment, so «Necesitas un plan» never
              // flashes for a Client whose receipt is in review.
              <PrimaryButton disabled label="Reservar esta clase" />
            ) : (
              <BookingOffFooter
                busy={resendReceipt.busy}
                error={resendReceipt.error}
                onAction={() => {
                  if (standing.kind === "in_review") navigation.navigate("PaymentStatus");
                  else if (standing.kind === "rejected")
                    void resendReceipt.resend(standing.payment);
                  else navigation.navigate("Plans");
                }}
                guestPassUsed={guestClass}
                planEndsOn={planEnd?.endsOn}
                reason={bookingOffReason(standing, hasPlan)}
              />
            )}
          </View>
        </TabletColumn>
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Audit CC-06 (C04 sobre-la-clase): padding 10/14, gap 4.
  aboutCard: {
    ...surfaces.card,
    gap: spacing.xs,
    paddingHorizontal: 0,
    paddingVertical: spacing.md,
  },
  actions: { gap: spacing.sm, marginTop: spacing.xs },
  centered: { textAlign: "center" },
  content: { paddingBottom: spacing.lg, paddingTop: spacing.xxs },
  panelScreen: { gap: spacing.md, padding: spacing.xl, paddingBottom: 0 },
  screen: { gap: spacing.md, paddingBottom: 0 },
  screenPhone: { gap: spacing.smd },
});
