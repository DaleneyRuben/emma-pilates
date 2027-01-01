import {
  getGetCurrentClientSubscriptionQueryKey,
  getListPlansQueryKey,
  getListUpcomingBookingsQueryKey,
  useGetCurrentClientSubscription,
  useListPlans,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  FootScrollView,
  illustrations,
  QueryFailure,
  Screen,
  ScreenTopBar,
  StateScreen,
  spacing,
  TabletColumn,
  usePullToRefresh,
  useLoadFailed,
  useRefetchOnFocus,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { useOpenPurchase } from "../payments/open-purchase";
import { useComingSoon } from "../presale/use-coming-soon";
import { seeWhatsComing } from "../presale/coming-soon";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { useRetryCachedHome } from "../home/retry-cached-home";
import { type BookingListParams, bookingList } from "../booking/booking-list";
import { guestClassAhead, useGuestClassState, withHeldGuestClass } from "../home/guest-class";
import { currentPlan, packagesFromPrice, planRecommendation } from "../plans/plan-catalog";
import { EndedPlan } from "./ended-plan";
import { freezeCardState } from "./freeze-card-state";
import { miPlanCase } from "./mi-plan-case";
import { MiPlanHead, MiPlanPage } from "./mi-plan-page";
import { planInForce } from "./plan-in-force";
import { SubscriptionLoading, SubscriptionRowsLoading } from "./subscription-loading";

type SubscriptionNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Booking", params: BookingListParams): void;
    (screen: "FreezePlan" | "Plans" | "RegularizePayment"): void;
  };
};

/**
 * C12 Mi plan (follow-up 361): one ring and one solid button for a Plan in
 * force (`miPlanCase`), and everything else as rows.
 */
export function SubscriptionScreen() {
  const navigation = useNavigation<SubscriptionNavigation>();
  const fetcher = useClientFetcher();
  const view = useGetCurrentClientSubscription({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const loaded = view.data?.status === 200 ? view.data.data : undefined;
  // Only her bookings say whether a guest still holds her free class.
  const bookings = useListUpcomingBookings({
    fetcher,
    query: {
      enabled: loaded !== undefined && guestClassAhead(loaded, new Date()),
      refetchOnMount: "always",
    },
  });
  const guestClass = useGuestClassState(loaded, bookings, view.dataUpdatedAt);
  const queryKeys = [
    getGetCurrentClientSubscriptionQueryKey(),
    getListUpcomingBookingsQueryKey(),
    getListPlansQueryKey(),
  ];
  useRefetchOnFocus(queryKeys);
  // ADR-0035: with no answer from the server, the Plan already saved stays; without
  // the error's «Reintentar» it asks again until the server answers.
  const loadFailed = useLoadFailed(view);
  useRetryCachedHome(view.isError && !loadFailed, queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const studioRules = useStudioRules(fetcher);
  // A purchase she started before is still finished, from «Comprar un plan».
  const { purchase, query: purchaseRead } = useOpenPurchase(fetcher);
  const nothingOnSale = useComingSoon() === true;
  const comingSoon = nothingOnSale && purchase === null;
  // C12u: the Plan's recommendation comes from the catalog, matched by name,
  // and «Paquetes desde» is her own price there.
  const plans = useListPlans({ fetcher, query: { refetchOnMount: "always" } });
  const [withdrawnToast, setWithdrawnToast] = useState(false);
  // E14: the reason a withdrawal did not go through, kept after the card goes away.
  const [freezeNotice, setFreezeNotice] = useState<string | null>(null);

  const back = () => navigation.goBack();
  const backLabel = useBackLabel();
  const withoutPlan = view.data?.status === 200 && view.data.data.status === "none";
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={back}
      // 12Tv: with its one column, the header too.
      tabletWidth={comingSoon && withoutPlan ? 720 : undefined}
      title="Mi plan"
    />
  );

  if (
    (view.isPending && !loadFailed) ||
    guestClass === "loading" ||
    (withoutPlan && nothingOnSale && purchaseRead.isLoading)
  ) {
    return (
      <MiPlanPage main={<SubscriptionLoading />} more={<SubscriptionRowsLoading />} onBack={back} />
    );
  }

  if (loadFailed || view.data?.status !== 200) {
    return (
      <MiPlanPage
        main={
          <>
            <MiPlanHead title="Mi plan" />
            <QueryFailure label="No pudimos cargar tu plan." onRetry={() => void view.refetch()} />
          </>
        }
        onBack={back}
      />
    );
  }

  const data = view.data.data;
  const { status, subscription, freeze } = data;

  if (status === "none" || subscription === null || subscription === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        {/* C12a/12Ta (344s): on the ground, its button as wide as the cards. */}
        {/* Follow-up 338b (C12v, 12Tv): no Plan is on sale yet. */}
        {comingSoon ? (
          <FootScrollView testID="subscription-none-scroll">
            <TabletColumn width={720}>
              <StateScreen
                flush
                illustration={illustrations.empty}
                layout="ground"
                outlinedAction={{
                  label: seeWhatsComing,
                  onPress: () => navigation.navigate("Plans"),
                }}
                testID="subscription-none"
                title="Los planes llegan muy pronto."
              />
            </TabletColumn>
          </FootScrollView>
        ) : (
          <FootScrollView testID="subscription-none-scroll">
            <StateScreen
              flush
              icon="card"
              illustration={illustrations.empty}
              layout="ground"
              primaryAction={{
                label: "Comprar un plan",
                onPress: () => navigation.navigate("Plans"),
              }}
              testID="subscription-none"
              title="Aún no tienes un plan."
            />
          </FootScrollView>
        )}
      </Screen>
    );
  }

  const catalog = plans.data?.status === 200 ? plans.data.data : [];
  const packagesFromPriceCentavos = packagesFromPrice(catalog);
  const recommendation = planRecommendation(currentPlan(data, catalog) ?? undefined);
  const today = boliviaCivilDate(new Date());
  if (status !== "expired") {
    const { main, more } = planInForce({
      data,
      onBook: () => navigation.navigate("Booking", bookingList()),
      onFreeze: () => navigation.navigate("FreezePlan"),
      onPlans: () => navigation.navigate("Plans"),
      onRegularize: () => navigation.navigate("RegularizePayment"),
      onRetryBookings: () => void bookings.refetch(),
      onWithdrawn: (withdrawn, notice) => {
        if (withdrawn) setWithdrawnToast(true);
        // An older reason never comes back beside the new answer.
        setFreezeNotice(notice ?? null);
        void view.refetch();
      },
      packagesFromPriceCentavos,
      shown: miPlanCase({
        // Unread, nothing says it was used either.
        booked: guestClass === "booked" || guestClass === "unread",
        recommendation,
        rules: studioRules,
        today,
        view: withHeldGuestClass(data, bookings),
      }),
      today,
      unread: guestClass === "unread",
    });
    return (
      <MiPlanPage
        main={main}
        more={more}
        notice={
          <>
            {withdrawnToast ? (
              <BrandToast onClose={() => setWithdrawnToast(false)} title="Retiramos tu solicitud" />
            ) : null}
            {freezeNotice === null ||
            (freeze != null && freezeCardState(freeze, today) !== null) ? null : (
              <BrandToast failed onClose={() => setFreezeNotice(null)} title={freezeNotice} />
            )}
          </>
        }
        onBack={back}
        refreshControl={refreshControl}
      />
    );
  }

  return (
    <EndedPlan
      data={data}
      onBack={back}
      onPlans={() => navigation.navigate("Plans")}
      packagesFromPriceCentavos={packagesFromPriceCentavos}
      recommendation={recommendation}
      refreshControl={refreshControl}
      subscription={subscription}
    />
  );
}

const styles = StyleSheet.create({
  screen: { gap: spacing.xs },
});
