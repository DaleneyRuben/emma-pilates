import {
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
  bookingClosure,
  planToStart,
  QueryFailure,
  Screen,
  ScreenHeader,
  spacing,
  TabletColumn,
  useStudioRules,
  useWideScreen,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import { approvedFreeze, isFrozen } from "../booking/frozen-day";
import { useClientFetcher } from "../client-fetcher";
import { useOpenPurchase } from "../payments/open-purchase";
import { usePaymentStanding } from "../payments/payment-standing";
import { freezeToAnnounce, HomeFreezeNotice } from "./home-freeze-notice";
import { HomeBlocks } from "./home-blocks";
import { HomeBookButton } from "./home-book-button";
import { HomeHeader } from "./home-header";
import type { HomeNavigation } from "./home-navigation";
import { HomeOfflineNotice } from "./home-offline-notice";
import { HomeOpenPurchase } from "./home-open-purchase";
import { firstBookingDay } from "./home-booking-day";
import { LoadingHome } from "./home-loading";
import { evaluationShortcut, referralShortcut } from "./home-format";
import { useGuestClassState } from "./guest-class";
import { GuestPassCard, InactiveInviteNotice, PurchasePlanCard } from "./home-plan-card";
import { PlanRow } from "./home-plan-row";
import { useComingSoon } from "../presale/use-coming-soon";
import { bookingOpensForPlan, PlanToStartCard } from "./plan-to-start-card";
import {
  ShortcutRow,
  ShortcutRows,
  ShortcutSection,
  ShortcutTile,
  ShortcutTiles,
  tilesFit,
  WithoutPlanShortcuts,
} from "./home-shortcuts";
import { homeStageCase } from "./home-stage-case";
import { HomeStagePage } from "./home-stage-page";
import { HomeUpcomingList } from "./home-upcoming-list";
import { NextClassCard, nextBookedClass } from "./next-class-card";
import { PhonePrompt } from "./phone-prompt";
import { HomeStandingNotice } from "./home-standing-notice";
import { ComingSoonShortcuts } from "../presale/presale-request";
import { bookingList } from "../booking/booking-list";
import { HomeFullWidth } from "./home-width";
import { promotionCardMaxWidth } from "./promotion-image";
import { PromotionsCarousel } from "./promotions-carousel";
import { serverFailed, useHomeRefresh } from "./use-home-refresh";
import { planInForce, usePackagesFromPrice } from "./use-packages-from-price";

export function HomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const fetcher = useClientFetcher();
  const queryOptions = { fetcher, query: { refetchOnMount: "always" } } as const;
  const profile = useGetCurrentClientProfile(queryOptions);
  const subscription = useGetCurrentClientSubscription(queryOptions);
  const evaluations = useListEvaluations({ scope: "upcoming" }, queryOptions);
  const referrals = useGetCurrentClientReferrals(queryOptions);
  const promotions = useListPromotions(queryOptions);
  const bookings = useListUpcomingBookings(queryOptions);
  const studioRules = useStudioRules(fetcher);
  const comingSoon = useComingSoon();
  const payment = usePaymentStanding(fetcher);
  const { standing } = payment;
  const openPurchase = useOpenPurchase(fetcher);
  const wide = useWideScreen();
  const { fontScale, width: windowWidth } = useWindowDimensions();
  const { loadedProfile, loadedSubscription, offlineNotice, refetchHome, refreshControl } =
    useHomeRefresh(profile, subscription);
  const packagesFromPriceCentavos = usePackagesFromPrice(loadedSubscription?.data);
  const passClass = useGuestClassState(
    loadedSubscription?.data,
    bookings,
    subscription.dataUpdatedAt,
  );

  const retry = () => {
    refetchHome();
    if (payment.failed) void payment.query.refetch();
    if (openPurchase.query.isError) void openPurchase.query.refetch();
  };

  // Follow-up 246: the hero waits for the Payment too, so a Client whose
  // receipt is in review never sees «Comprar un plan» flash first.
  const purchasePending = payment.pending || openPurchase.query.isLoading;
  if (profile.isPending || subscription.isPending || purchasePending) {
    return <LoadingHome />;
  }

  // Audit 1.7.0, cause A: a Payment the server failed to read may be in
  // review, so without a Plan Inicio cannot offer to buy one. Out of reach,
  // the last answers saved still show (FIX-011).
  const holdsPlan = planInForce(loadedSubscription?.data);

  if (
    loadedProfile === undefined ||
    loadedSubscription === undefined ||
    (serverFailed(payment.query) && !holdsPlan) ||
    // «Muy pronto» would hide the purchase she may still finish.
    (comingSoon === true && serverFailed(openPurchase.query) && !holdsPlan)
  ) {
    return (
      <Screen>
        <ScreenHeader title="Inicio" />
        <QueryFailure label="No pudimos cargar tu inicio." onRetry={retry} />
      </Screen>
    );
  }

  const view = loadedSubscription.data;
  const upcomingEvaluations = evaluations.data?.status === 200 ? evaluations.data.data.items : [];
  const nextEvaluation = upcomingEvaluations[0];
  const referralCount =
    referrals.data?.status === 200 ? referrals.data.data.referrals.length : undefined;
  const hasActivePlan = holdsPlan && view.subscription != null;

  // Booking ADR-0020: a purchase without its receipt leads Inicio. After a
  // rejection its own card stays: it sends another receipt for the same Plan.
  const pause = hasActivePlan ? view.pause : undefined;
  const purchase = standing.kind === "none" && pause === undefined ? openPurchase.purchase : null;
  const nothingBought = standing.kind === "none" && purchase === null;
  // Follow-up 338b: before any Plan is on sale there is nothing to buy or book.
  const planOnTheWay = comingSoon === true && !hasActivePlan && nothingBought;
  // C02f: a Guest Pass is not a paid Plan; its card is the screen's offer.
  const guestPass = hasActivePlan && view.subscription?.guestPass !== undefined;
  const guestClass = guestPass ? passClass : "settled";
  if (guestClass === "loading") return <LoadingHome />;
  // Follow-up 331 (C2, C5): an observed payment holds the Plan, so Inicio
  // offers no booking and no plan row, as without a Plan.
  const bookable = hasActivePlan && pause === undefined;
  const nextClass =
    // A list that may miss her free class does not name the next one either.
    hasActivePlan && guestClass !== "unread" && bookings.data?.status === 200
      ? nextBookedClass(bookings.data.data)
      : undefined;
  // Audit 1.7.0, cause A: without them her next class only disappeared.
  const bookingsUnread = (hasActivePlan && serverFailed(bookings)) || guestClass === "unread";
  const today = boliviaCivilDate(new Date());
  const ranOut =
    view.classesRanOut === true && nothingBought && nextClass === undefined && !bookingsUnread;
  // Owner, 2026-12-23 (idea 1): her Plan starts later; until a class is booked
  // its day leads Inicio, where the next class would.
  const ahead = pause === undefined ? planToStart(view) : null;
  // Owner, 2026-12-23 (boards AP): before the studio opens booking, Inicio
  // offers none, and says she will be told.
  const closed = bookingClosure(studioRules) !== null;
  const aheadOpensOn = ahead === null ? null : bookingOpensForPlan(ahead.startsOn, studioRules);
  const aheadOpen = aheadOpensOn !== null && aheadOpensOn <= today;
  const aheadLeads = ahead !== null && nextClass === undefined && !bookingsUnread;
  const bookingDay = firstBookingDay(view, studioRules, today);
  const backOn = bookingDay === null || bookingDay === today ? undefined : bookingDay;
  const freezeNotice = hasActivePlan ? freezeToAnnounce(approvedFreeze(view, today), today) : null;
  const evaluationTile = {
    hint: evaluationShortcut(upcomingEvaluations),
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
  // Audit 5-03: offline the first read is paused, so nothing is on its way.
  const promotionsShown = promotions.isLoading || promotionCount > 0;
  // 02T: on a tablet the next class sits beside the Plan and the button, then
  // the promotion, then «Tus próximas clases» beside the shortcuts.
  const pairedOnTablet =
    wide && nextClass !== undefined && bookable && view.subscription?.guestPass === undefined;
  // Board 02T Android (800 pt, audit row 31): one 720 column where only the
  // next class and the plan pair up; the iPad (834 pt and up) keeps two columns.
  const narrowPair = pairedOnTablet && windowWidth < narrowTabletWidth;
  const iPadPairs = pairedOnTablet && !narrowPair;
  // 19A: her only class already leads the page, so a tablet does not list it again.
  const booked = bookings.data?.status === 200 ? bookings.data.data : [];
  const listed = booked.filter(({ kind }) => kind === "booking").length > 1;
  const tilesStacked = (iPadPairs && listed) || !tilesFit({ fontScale, width: windowWidth });
  const leadBlock =
    ahead !== null && aheadLeads ? (
      <PlanToStartCard
        first={view.previousPlan === undefined}
        onBook={() => navigation.navigate("Booking", bookingList())}
        onDetail={() => navigation.navigate("Subscription")}
        open={aheadOpen}
        opensOn={aheadOpensOn}
        plan={ahead}
      />
    ) : nextClass === undefined ? (
      bookingsUnread ? (
        <QueryFailure
          label="No pudimos cargar tus reservas."
          onRetry={() => void bookings.refetch()}
          variant="card"
        />
      ) : null
    ) : (
      // C7 A (owner 2026-11-19): the next class leads Inicio.
      <View style={styles.underPromotion}>
        <NextClassCard
          booking={nextClass}
          // C02p: beside the promotions strip the phone's card is the compact one;
          // 02T Android draws it always.
          compact={wide ? !iPadPairs : promotionCount > 0}
          wide={iPadPairs}
          onPress={() => navigation.navigate("Bookings")}
          // Rosa Emma C02c2, C02f: a notice or the Guest Pass card is the
          // screen's one hero.
          quiet={
            pause !== undefined ||
            !nothingBought ||
            freezeNotice !== null ||
            (guestPass && guestClass !== "booked")
          }
        />
      </View>
    );
  const promotionsBlock = (
    <PromotionsCarousel
      loading={promotions.isLoading}
      onImageMissing={() => void promotions.refetch()}
      promotions={promotions.data?.status === 200 ? promotions.data.data : []}
    />
  );
  const bookBlock =
    bookable &&
    !closed &&
    !aheadLeads &&
    view.subscription?.guestPass === undefined &&
    (ranOut || bookingDay !== null) ? (
      <HomeBookButton
        another={nextClass !== undefined}
        onBook={() => navigation.navigate("Booking", bookingList(backOn))}
        onRenew={() => navigation.navigate("Plans")}
        ranOut={ranOut}
        // A rejected receipt's block holds the solid action (C8 C).
        secondary={standing.kind === "rejected"}
      />
    ) : null;
  const planBlock =
    hasActivePlan && view.subscription?.guestPass !== undefined ? (
      <GuestPassCard
        closed={closed}
        onBook={() => navigation.navigate("Booking", bookingList())}
        onDetail={() => navigation.navigate("Subscription")}
        onPurchase={() => navigation.navigate("Plans")}
        view={view}
      />
    ) : hasActivePlan ? (
      pause === undefined ? (
        <PlanRow
          closed={closed}
          frozen={isFrozen(today, approvedFreeze(view, today))}
          onPress={() => navigation.navigate("Subscription")}
          ranOut={ranOut}
          startsLater={ahead !== null}
          subscription={view.subscription!}
        />
      ) : null
    ) : nothingBought ? (
      <>
        {view.inactiveInvite === undefined ? null : (
          <InactiveInviteNotice hostFirstName={view.inactiveInvite.hostFirstName} />
        )}
        <PurchasePlanCard
          onPurchase={() => navigation.navigate("Plans")}
          packagesFromPriceCentavos={packagesFromPriceCentavos}
        />
      </>
    ) : null;

  // Follow-up 360: one big drawing while there is nothing to show of a Plan.
  const stage = homeStageCase({
    ahead:
      ahead !== null && aheadLeads ? { open: aheadOpen, opensOn: aheadOpensOn, plan: ahead } : null,
    hasActivePlan,
    planOnTheWay,
    purchase,
    quiet:
      pause === undefined && freezeNotice === null && nextClass === undefined && !bookingsUnread,
    standing,
    view,
  });

  const shortcutsBlock = planOnTheWay ? (
    <ComingSoonShortcuts
      onRules={() => navigation.navigate("ProfileTab", { screen: "StudioRules", initial: false })}
      onStudio={() => navigation.navigate("ProfileTab", { screen: "Studio", initial: false })}
    />
  ) : (
    <ShortcutSection>
      {aheadLeads ? (
        <ShortcutRows>
          <ShortcutRow
            {...evaluationTile}
            note={nextEvaluation === undefined ? undefined : evaluationTile.hint}
          />
        </ShortcutRows>
      ) : bookable ? (
        <ShortcutTiles stacked={tilesStacked}>
          <ShortcutTile {...evaluationTile} stacked={tilesStacked} />
          {/* Boards I1-inicio: no invitation here until her Plan starts. */}
          {ahead === null ? <ShortcutTile {...referralTile} stacked={tilesStacked} /> : null}
        </ShortcutTiles>
      ) : (
        <WithoutPlanShortcuts
          closed={closed}
          evaluation={{
            ...evaluationTile,
            note:
              nextEvaluation !== undefined
                ? evaluationTile.hint
                : pause === undefined && standing.kind === "none"
                  ? undefined
                  : "Agenda tu cita",
          }}
          locked={pause !== undefined || !nothingBought}
          lockedNote={
            pause === undefined && standing.kind === "in_review"
              ? "Tu pago está en revisión"
              : undefined
          }
          onBook={() => navigation.navigate("Booking", bookingList())}
        />
      )}
    </ShortcutSection>
  );

  const offline = offlineNotice ? <HomeOfflineNotice /> : null;

  if (stage !== null) {
    return (
      <HomeStagePage
        closed={closed}
        first={view.previousPlan === undefined}
        inviteHost={stage.kind === "buy" ? view.inactiveInvite?.hostFirstName : undefined}
        offline={offline}
        packagesFromPriceCentavos={packagesFromPriceCentavos}
        profile={loadedProfile.data}
        promotions={promotionsShown ? promotionsBlock : null}
        refreshControl={refreshControl}
        shortcuts={shortcutsBlock}
        stage={stage}
      />
    );
  }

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
          wide={iPadPairs}
        />
        {/* 02T: the iPad's pairs span the full content width, 16 pt apart. */}
        <TabletColumn
          gap={iPadPairs ? spacing.lg : spacing.md}
          phoneGap={promotionsShown ? spacing.smLg : spacing.md}
          width={iPadPairs ? "full" : 720}
        >
          {offline}
          <HomeFullWidth.Provider value={iPadPairs}>
            <HomeStandingNotice
              closed={closed}
              hasActivePlan={hasActivePlan}
              onOpenPayment={() => navigation.navigate("PaymentStatus")}
              onOpenSubscription={() => navigation.navigate("Subscription")}
              onRegularize={() => navigation.navigate("RegularizePayment")}
              pause={pause}
              planName={view.subscription?.planName ?? ""}
              standing={standing}
            />
            {purchase === null ? null : (
              <HomeOpenPurchase
                hasActivePlan={hasActivePlan}
                onChoosePlan={() => navigation.navigate("Plans", { purchaseClosed: true })}
                onOpenPayment={() =>
                  navigation.navigate("Payment", { purchaseIntentId: purchase.id })
                }
                onOpenStatus={() => navigation.navigate("PaymentStatus")}
                purchase={purchase}
              />
            )}
            {freezeNotice === null ? null : (
              <HomeFreezeNotice
                freeze={freezeNotice}
                onOpen={() => navigation.navigate("Subscription")}
              />
            )}
          </HomeFullWidth.Provider>
          <HomeBlocks
            book={bookBlock}
            lead={leadBlock}
            pair={narrowPair ? "narrow" : pairedOnTablet ? "wide" : undefined}
            plan={aheadLeads || guestClass !== "settled" ? null : planBlock}
            planFirst={guestPass}
            promotions={promotionsBlock}
            shortcuts={shortcutsBlock}
            upcoming={
              listed ? (
                <HomeUpcomingList
                  bookings={booked}
                  onOpen={() => navigation.navigate("Bookings")}
                />
              ) : null
            }
          />
        </TabletColumn>
      </BandScrollView>
      <PhonePrompt client={loadedProfile.data} />
    </Screen>
  );
}

/** Under this width a tablet's Inicio is the 02T Android board's single column. */
const narrowTabletWidth = 820;

const styles = StyleSheet.create({
  // On a tablet the blocks line up with the carousel, which starts at the left edge.
  underPromotion: { alignSelf: "flex-start", maxWidth: promotionCardMaxWidth, width: "100%" },
  content: { gap: spacing.md, paddingBottom: spacing.xxl },
  contentTight: { gap: spacing.smLg },
  screen: { paddingBottom: 0 },
});
