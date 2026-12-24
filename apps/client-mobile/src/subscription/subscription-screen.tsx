import {
  getGetCurrentClientSubscriptionQueryKey,
  getListUpcomingBookingsQueryKey,
  useGetCurrentClientSubscription,
  useListPlans,
  useListUpcomingBookings,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  formatBolivianos,
  illustrations,
  PrimaryButton,
  QueryFailure,
  Screen,
  ScreenTopBar,
  StateScreen,
  SectionTitle,
  spacing,
  TabletColumn,
  TabletColumns,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
  useStudioRules,
  FootScrollView,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { seeWhatsComing } from "../presale/coming-soon";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { type BookingListParams, bookingList } from "../booking/booking-list";
import { guestClassAhead, useGuestClassState } from "../home/guest-class";
import { currentPlan, planRecommendation } from "../plans/plan-catalog";
import { formatCivilDate } from "../home/home-format";
import { freezeCardState } from "./freeze-card-state";
import { miPlanCase } from "./mi-plan-case";
import { MiPlanHead, MiPlanPage } from "./mi-plan-page";
import { planInForce } from "./plan-in-force";
import { SubscriptionLoading } from "./subscription-loading";
import { DetailRows, SubscriptionHero } from "./subscription-parts";

type SubscriptionNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "Booking", params: BookingListParams): void;
    (screen: "FreezePlan" | "Plans" | "RegularizePayment"): void;
  };
};

/**
 * C12 Mi plan (follow-up 361): one ring and one solid button for a Plan in
 * force (`miPlanCase`), and everything else as rows between lines.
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
  const queryKeys = [getGetCurrentClientSubscriptionQueryKey(), getListUpcomingBookingsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const studioRules = useStudioRules(fetcher);
  // C12u: the Plan's recommendation comes from the catalog, matched by name.
  const plans = useListPlans({ fetcher });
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
      tabletWidth={studioRules?.plansFromPriceCentavos === null && withoutPlan ? 720 : undefined}
      title="Mi plan"
    />
  );

  if (view.isPending || guestClass === "loading") {
    return <MiPlanPage main={<SubscriptionLoading />} onBack={back} />;
  }

  if (view.isError || view.data.status !== 200) {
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
  const { status, subscription, founderRenewalDeadline, freeze } = data;

  if (status === "none" || subscription === null || subscription === undefined) {
    return (
      <Screen style={styles.screen}>
        {header}
        {/* C12a/12Ta (344s): on the ground, its button as wide as the cards. */}
        {/* Follow-up 338b (C12v, 12Tv): no Plan is visible yet. */}
        {studioRules?.plansFromPriceCentavos === null ? (
          <TabletColumn width={720}>
            <StateScreen
              flush
              illustration={illustrations.side}
              layout="ground"
              outlinedAction={{
                label: seeWhatsComing,
                onPress: () => navigation.navigate("Plans"),
              }}
              testID="subscription-none"
              title="Los planes llegan muy pronto."
            />
          </TabletColumn>
        ) : (
          <StateScreen
            flush
            icon="card"
            illustration={illustrations.side}
            layout="ground"
            primaryAction={{
              label: "Comprar un plan",
              onPress: () => navigation.navigate("Plans"),
            }}
            testID="subscription-none"
            title="Aún no tienes un plan."
          />
        )}
      </Screen>
    );
  }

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
      plansFromPriceCentavos: studioRules?.plansFromPriceCentavos,
      shown: miPlanCase({
        // Unread, nothing says it was used either.
        booked: guestClass === "booked" || guestClass === "unread",
        recommendation: planRecommendation(
          currentPlan(data, plans.data?.status === 200 ? plans.data.data : []) ?? undefined,
        ),
        rules: studioRules,
        today,
        view: data,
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
              <BrandToast onClose={() => setFreezeNotice(null)} title={freezeNotice} />
            )}
          </>
        }
        onBack={back}
        refreshControl={refreshControl}
      />
    );
  }

  const { voidedOn } = data;
  const recommendation = planRecommendation(
    currentPlan(data, plans.data?.status === 200 ? plans.data.data : []) ?? undefined,
  );
  const details: [string, string][] = [
    ...(recommendation === null ? [] : [["Recomendado", recommendation] as [string, string]]),
    ["Empezó", formatCivilDate(subscription.startsOn)],
  ];

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
        <TabletColumns
          stackGap={spacing.md}
          left={<SubscriptionHero subscription={subscription} voidedOn={voidedOn} />}
          right={
            <>
              <DetailRows rows={details} title="Detalles" />
              <View>
                <SectionTitle>Elige tu próximo plan</SectionTitle>
                <View style={styles.purchase} testID="subscription-purchase">
                  {/* Round 2 C12b/C12b2: the lowest price alone, or no line. */}
                  {studioRules?.plansFromPriceCentavos == null ? null : (
                    <Text variant="cuerpo">
                      {`Paquetes desde ${formatBolivianos(studioRules.plansFromPriceCentavos)}.`}
                    </Text>
                  )}
                  <PrimaryButton
                    label="Comprar un plan"
                    onPress={() => navigation.navigate("Plans")}
                  />
                  {/* Idea 9 (owner, 2026-12-23): it stays after the plan ends. */}
                  {founderRenewalDeadline == null ? null : (
                    <Text style={styles.renewNote} variant="secundario">
                      {`Tu próximo plan debe empezar el ${formatCivilDate(founderRenewalDeadline)} o antes para mantener tu 15 % de descuento.`}
                    </Text>
                  )}
                </View>
              </View>
            </>
          }
        />
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.smLg, paddingBottom: spacing.xl },
  purchase: { gap: spacing.md },
  renewNote: { textAlign: "center" },
  screen: { gap: spacing.xs },
});
