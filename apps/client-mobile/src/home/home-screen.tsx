import {
  getGetCurrentClientProfileQueryKey,
  getGetCurrentClientReferralsQueryKey,
  getGetCurrentClientSubscriptionQueryKey,
  getGetCurrentPaymentQueryKey,
  getListEvaluationsQueryKey,
  getListPromotionsQueryKey,
  getListUpcomingBookingsQueryKey,
  useGetCurrentClientProfile,
  useGetCurrentClientReferrals,
  useGetCurrentClientSubscription,
  useListEvaluations,
  useListPromotions,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import {
  BandScrollView,
  boliviaCivilDate,
  NoticeRow,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenHeader,
  spacing,
  TabletColumn,
  TabletColumns,
  useConnectionLost,
  useIsOnline,
  useOwnOfflineNotice,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
  useWideScreen,
} from "@pilates/mobile-core";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useEffect, useRef } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { approvedFreeze } from "../booking/frozen-day";
import { useClientFetcher } from "../client-fetcher";
import { usePaymentStanding } from "../payments/payment-standing";
import { useResendReceipt } from "../payments/use-resend-receipt";
import { freezeToAnnounce, HomeFreezeNotice } from "./home-freeze-notice";
import { HomeHeader } from "./home-header";
import { HomeLoading } from "./home-loading";
import { evaluationShortcut, referralShortcut } from "./home-format";
import { bookingLockNote, PaymentInReviewCard, PaymentRejectedCard } from "./home-payment-card";
import { GuestPassCard, InactiveInviteNotice, PurchasePlanCard } from "./home-plan-card";
import { PlanRow } from "./home-plan-row";
import {
  LockedShortcutRow,
  ShortcutRow,
  ShortcutRows,
  ShortcutSection,
  ShortcutTile,
  ShortcutTiles,
} from "./home-shortcuts";
import { useRetryCachedHome } from "./retry-cached-home";
import { HomeUpcomingList } from "./home-upcoming-list";
import { NextClassCard, nextBookedClass } from "./next-class-card";
import { PhonePrompt } from "./phone-prompt";
import { bookingList, type BookingListParams } from "../booking/booking-list";
import { promotionCardMaxWidth } from "./promotion-image";
import { PromotionsCarousel } from "./promotions-carousel";

type HomeNavigation = {
  navigate: {
    (screen: "Booking", params: BookingListParams): void;
    (
      screen:
        | "Bookings"
        | "Plans"
        | "PaymentStatus"
        | "Subscription"
        | "EvaluationAvailability"
        | "Notifications"
        | "ProfileTab"
        | "Referrals",
    ): void;
  };
};

export function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const fetcher = useClientFetcher();
  const online = useIsOnline();
  const queryOptions = { fetcher, query: { refetchOnMount: "always" } } as const;
  const profile = useGetCurrentClientProfile(queryOptions);
  const subscription = useGetCurrentClientSubscription(queryOptions);
  const evaluations = useListEvaluations({ scope: "upcoming" }, queryOptions);
  const referrals = useGetCurrentClientReferrals(queryOptions);
  const promotions = useListPromotions(queryOptions);
  const bookings = useListUpcomingBookings(queryOptions);
  const studioRules = useStudioRules(fetcher);
  const { pending: paymentPending, standing } = usePaymentStanding(fetcher);
  const resendReceipt = useResendReceipt();
  const wide = useWideScreen();
  const { width: windowWidth } = useWindowDimensions();
  const queryKeys = [
    getGetCurrentClientProfileQueryKey(),
    getGetCurrentClientSubscriptionQueryKey(),
    getGetCurrentPaymentQueryKey(),
    getListEvaluationsQueryKey({ scope: "upcoming" }),
    getGetCurrentClientReferralsQueryKey(),
    getListPromotionsQueryKey(),
    getListUpcomingBookingsQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);

  const refetchHome = () => {
    void Promise.all([profile.refetch(), subscription.refetch()]);
  };
  const refetchHomeRef = useRef(refetchHome);
  // A mount while already online is not a connection returning, so the first
  // observed state only records itself. A later change from offline refetches.
  const wasOffline = useRef(online ? false : null);
  useEffect(() => {
    refetchHomeRef.current = refetchHome;
    if (online && wasOffline.current === true) refetchHomeRef.current();
    wasOffline.current = !online;
  });

  // A network failure keeps the last successful answer (TanStack leaves it in
  // `data`) and reports the error. Inicio renders that answer instead of the
  // failure (FIX-011); the app's one offline banner says so (FIX-090).
  const loadedProfile = profile.data?.status === 200 ? profile.data : undefined;
  const loadedSubscription = subscription.data?.status === 200 ? subscription.data : undefined;
  const showingCachedHome =
    (profile.isError || subscription.isError) &&
    loadedProfile !== undefined &&
    loadedSubscription !== undefined;
  useRetryCachedHome(showingCachedHome, queryKeys);
  // C02i3: Inicio says it under the greeting, so the top banner steps aside;
  // only when the connection is really lost (a 502 page is not «Sin conexión»).
  const connectionLost = useConnectionLost();
  const offlineNotice = showingCachedHome && connectionLost;
  const focused = useIsFocused();
  useOwnOfflineNotice(focused && offlineNotice);

  // Follow-up 246: the hero waits for the Payment too, so a Client whose
  // receipt is in review never sees «Comprar un plan» flash first.
  if (profile.isPending || subscription.isPending || paymentPending) {
    return (
      // Owner decision 9 (C02i): the title and the shape of Inicio.
      <Screen>
        <ScreenHeader title="Inicio" />
        <HomeLoading />
      </Screen>
    );
  }

  if (loadedProfile === undefined || loadedSubscription === undefined) {
    return (
      <Screen>
        <ScreenHeader title="Inicio" />
        <QueryFailure label="No pudimos cargar tu inicio." onRetry={refetchHome} />
      </Screen>
    );
  }

  const view = loadedSubscription.data;
  const nextEvaluation =
    evaluations.data?.status === 200 ? evaluations.data.data.items[0] : undefined;
  const referralCount =
    referrals.data?.status === 200 ? referrals.data.data.referrals.length : undefined;
  const hasActivePlan =
    (view.status === "active" || view.status === "expiring_soon") &&
    view.subscription !== null &&
    view.subscription !== undefined;

  // C02f: a Guest Pass is not a paid Plan; its card is the screen's offer.
  const guestPass = hasActivePlan && view.subscription?.guestPass !== undefined;
  const nextClass =
    hasActivePlan && bookings.data?.status === 200
      ? nextBookedClass(bookings.data.data)
      : undefined;
  const today = boliviaCivilDate(new Date());
  const freezeNotice = hasActivePlan ? freezeToAnnounce(approvedFreeze(view, today), today) : null;
  const evaluationTile = {
    hint: evaluationShortcut(nextEvaluation?.startsAt),
    // Redesign C02: the leaf, as the board draws it.
    icon: "leaf",
    label: "Evaluación nutricional",
    onPress: () => navigation.navigate("EvaluationAvailability"),
  } as const;
  const referralTile = {
    hint: referralShortcut(referralCount),
    icon: "heart",
    label: "Invita a una amiga",
    onPress: () => navigation.navigate("Referrals"),
  } as const;

  const promotionCount = promotions.data?.status === 200 ? promotions.data.data.length : 0;
  const promotionsShown = promotions.isPending || promotionCount > 0;
  const nextClassBlock =
    nextClass === undefined ? null : (
      // C7 A (owner 2026-11-19): the next class leads Inicio.
      <View style={styles.underPromotion}>
        <NextClassCard
          booking={nextClass}
          // C02p: beside the promotions strip the phone's card is the compact one.
          compact={!wide && promotionCount > 0}
          onPress={() => navigation.navigate("Bookings")}
          // Rosa Emma C02c2, C02f: a notice or the Guest Pass card is the
          // screen's one hero.
          quiet={
            standing.kind !== "none" ||
            freezeNotice !== null ||
            view.subscription?.guestPass !== undefined
          }
        />
      </View>
    );
  const promotionsBlock = (
    <PromotionsCarousel
      loading={promotions.isPending}
      onImageMissing={() => void promotions.refetch()}
      promotions={promotions.data?.status === 200 ? promotions.data.data : []}
    />
  );
  const bookBlock =
    hasActivePlan && view.subscription?.guestPass === undefined ? (
      // FIX-082 (Inicio option A): the one solid action, under the promotion;
      // a Guest Pass card carries its own. A rejected receipt's block holds
      // the solid action, so booking turns secondary there (C8 C).
      <View style={styles.underPromotion} testID="home-book-frame">
        {standing.kind === "rejected" ? (
          <OutlinedButton
            label="Reservar una clase"
            onPress={() => navigation.navigate("Booking", bookingList())}
            testID="home-book"
          />
        ) : (
          <PrimaryButton
            label={nextClass === undefined ? "Reservar una clase" : "Reservar otra clase"}
            onPress={() => navigation.navigate("Booking", bookingList())}
            testID="home-book"
          />
        )}
      </View>
    ) : null;
  const planBlock =
    hasActivePlan && view.subscription?.guestPass !== undefined ? (
      <GuestPassCard
        onBook={() => navigation.navigate("Booking", bookingList())}
        onDetail={() => navigation.navigate("Subscription")}
        onPurchase={() => navigation.navigate("Plans")}
        view={view}
      />
    ) : hasActivePlan ? (
      <PlanRow
        expiringSoon={view.status === "expiring_soon"}
        onPress={() => navigation.navigate("Subscription")}
        subscription={view.subscription!}
      />
    ) : standing.kind === "none" ? (
      <>
        {view?.inactiveInvite === undefined ? null : (
          <InactiveInviteNotice hostFirstName={view.inactiveInvite.hostFirstName} />
        )}
        <PurchasePlanCard
          onPurchase={() => navigation.navigate("Plans")}
          plansFromPriceCentavos={studioRules?.plansFromPriceCentavos}
        />
      </>
    ) : null;
  // 02T: on a tablet the next class sits beside the Plan and the button, then
  // the promotion, then «Tus próximas clases» beside the shortcuts.
  const pairedOnTablet =
    wide && nextClass !== undefined && hasActivePlan && view.subscription?.guestPass === undefined;
  // Board 02T Android (800 pt, audit row 31): one 720 column where only the
  // next class and the plan pair up; the iPad (834 pt and up) keeps two columns.
  const narrowPair = pairedOnTablet && windowWidth < narrowTabletWidth;
  const iPadPairs = pairedOnTablet && !narrowPair;

  const shortcutsBlock = (
    <ShortcutSection>
      {hasActivePlan ? (
        <ShortcutTiles stacked={pairedOnTablet && !narrowPair}>
          <ShortcutTile {...evaluationTile} />
          <ShortcutTile {...referralTile} />
        </ShortcutTiles>
      ) : (
        <ShortcutRows>
          {/* Follow-up 294 §2 (C02b): she may browse without a Plan; a
                payment in review or rejected keeps its lock (C02c, C02d). */}
          {standing.kind === "none" ? (
            <ShortcutRow
              icon="calendar"
              label="Reservar una clase"
              note="Mira los horarios"
              onPress={() => navigation.navigate("Booking", bookingList())}
            />
          ) : (
            <LockedShortcutRow label="Reservar una clase" note={bookingLockNote[standing.kind]} />
          )}
          {/* Walkthrough n.º 22: only a paid plan can give a free class. */}
          <ShortcutRow
            {...evaluationTile}
            note={nextEvaluation === undefined ? "Agenda tu cita" : evaluationTile.hint}
          />
        </ShortcutRows>
      )}
    </ShortcutSection>
  );

  return (
    <Screen style={styles.screen}>
      <BandScrollView
        // C02p, C02p2: beside the promotions strip the phone column is 10 apart.
        contentContainerStyle={[styles.content, !wide && promotionsShown && styles.contentTight]}
        refreshControl={refreshControl}
        testID="home-scroll"
      >
        <HomeHeader
          onNotifications={() => navigation.navigate("Notifications")}
          onProfile={() => navigation.navigate("ProfileTab")}
          profile={loadedProfile.data}
        />
        {/* 02T: the iPad's pairs span the full content width, 16 pt apart. */}
        <TabletColumn gap={iPadPairs ? spacing.lg : spacing.md} width={iPadPairs ? "full" : 720}>
          {offlineNotice ? (
            <NoticeRow
              icon="wifi"
              message="Sin conexión. Mostrando la última información guardada."
              testID="home-offline-notice"
            />
          ) : null}
          {standing.kind === "in_review" ? (
            <PaymentInReviewCard
              hasActivePlan={hasActivePlan}
              onOpen={() => navigation.navigate("PaymentStatus")}
              payment={standing.payment}
            />
          ) : standing.kind === "rejected" ? (
            <PaymentRejectedCard
              busy={resendReceipt.busy}
              error={resendReceipt.error}
              hasActivePlan={hasActivePlan}
              onResend={() => void resendReceipt.resend(standing.payment)}
              payment={standing.payment}
            />
          ) : null}
          {freezeNotice === null ? null : (
            <HomeFreezeNotice
              freeze={freezeNotice}
              onOpen={() => navigation.navigate("Subscription")}
            />
          )}
          {narrowPair ? (
            <>
              <TabletColumns left={nextClassBlock} right={planBlock} testID="home-pair" />
              {bookBlock}
              {promotionsBlock}
              <HomeUpcomingList
                bookings={bookings.data?.status === 200 ? bookings.data.data : []}
                onOpen={() => navigation.navigate("Bookings")}
              />
              {shortcutsBlock}
            </>
          ) : pairedOnTablet ? (
            <>
              <TabletColumns
                gap={spacing.xl}
                left={nextClassBlock}
                ratio={iPadRatio}
                right={
                  <>
                    {planBlock}
                    {bookBlock}
                  </>
                }
                stackGap={spacing.md}
              />
              {promotionsBlock}
              <TabletColumns
                gap={spacing.xl}
                left={
                  <HomeUpcomingList
                    bookings={bookings.data?.status === 200 ? bookings.data.data : []}
                    onOpen={() => navigation.navigate("Bookings")}
                  />
                }
                ratio={iPadRatio}
                right={shortcutsBlock}
                stackGap={spacing.md}
              />
            </>
          ) : guestPass ? (
            // C02f: the guest card comes before any promotion.
            <>
              {nextClassBlock}
              {planBlock}
              {promotionsBlock}
            </>
          ) : (
            // Redesign C02, C02p: the next class, the one solid button, the
            // promotions strip, then the plan.
            <>
              {nextClassBlock}
              {bookBlock}
              {promotionsBlock}
              {planBlock}
            </>
          )}
          {pairedOnTablet || guestPass ? null : shortcutsBlock}
        </TabletColumn>
      </BandScrollView>
      <PhonePrompt client={loadedProfile.data} />
    </Screen>
  );
}

/** Under this width a tablet's Inicio is the 02T Android board's single column. */
const narrowTabletWidth = 820;
// 02T: the iPad's two columns share the width 1.15 : 1.
const iPadRatio = [1.15, 1] as const;

const styles = StyleSheet.create({
  // On a tablet the blocks line up with the carousel, which starts at the left edge.
  underPromotion: { alignSelf: "flex-start", maxWidth: promotionCardMaxWidth, width: "100%" },
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  contentTight: { gap: spacing.smLg },
  screen: { paddingBottom: 0 },
});
