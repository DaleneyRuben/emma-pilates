import {
  useGetCurrentClientSubscription,
  useListPlans,
  type PlanDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  colors,
  FadeScrollView,
  Glyph,
  QueryFailure,
  radii,
  Screen,
  ScreenTopBar,
  spacing,
  surfaces,
  TabletGrid,
  Text,
  useStickyNotice,
  useWideScreen,
} from "@pilates/mobile-core";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { useEffect, useState } from "react";
import { StyleSheet, View } from "react-native";

import { comingSoonTitle } from "../presale/coming-soon";
import { PresaleWelcome } from "../presale/presale-request";
import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { usePaymentStanding } from "../payments/payment-standing";
import { PlanDurationTabs, PlanOfferCard, SingleClassAnchor } from "./plan-cards";
import { currentPlan, type DurationKey, initialDurationTab, planCatalog } from "./plan-catalog";
import { PlansLoading } from "./plans-loading";

/** Set when «Subir otro comprobante» found the rejected Plan no longer sold. */
export type PlansParams = {
  /** She closed her open purchase to choose again: «Compra cerrada.» (I2-elige). */
  purchaseClosed?: true;
  rejectedPlanGone?: true;
};

type PlansNavigation = {
  goBack: () => void;
  navigate: (screen: "PlanDetail", params: { planId: string }) => void;
  replace: (screen: "PaymentStatus") => void;
  setParams: (params: PlansParams) => void;
};

/** The places left the API sends (BKM-019) only while 10 or fewer remain. */
function launchPlacesLeft(plans: readonly PlanDto[]): number | null {
  const counts = plans.flatMap((plan) =>
    plan.launchPlacesLeft === undefined ? [] : [plan.launchPlacesLeft],
  );
  return counts.length === 0 ? null : Math.min(...counts);
}

const scarcityLine = (placesLeft: number) =>
  placesLeft === 1
    ? "¡Queda solo 1 lugar con 15 % de descuento!"
    : `¡Quedan solo ${placesLeft} lugares con 15 % de descuento!`;

/**
 * Walkthrough n.º 13: the launch banner while the 15 % applies to this
 * Client, in the strong tone with the count when few places are left (C08b).
 * It never says «Fundadora» nor how many places there were. Rosa Emma: a
 * white card with a plain icon (C08c).
 */
function LaunchBanner({ placesLeft }: { placesLeft: number | null }) {
  const scarce = placesLeft !== null;
  if (scarce) {
    // Redesign C08b: the count is the screen's main card, the flame on a white disc.
    return (
      <View accessibilityRole="text" style={styles.bannerStrong} testID="plans-launch-banner">
        <View style={styles.flameDisc}>
          <Glyph color={colors.text} name="flame" size={22} strokeWidth={1.7} />
        </View>
        <Text style={styles.bannerText} tone="onRose" variant="titulo-lista">
          {scarcityLine(placesLeft)}
        </Text>
      </View>
    );
  }
  // Redesign C08: informative, so a line with its icon on a white strip.
  return (
    <View accessibilityRole="text" style={styles.banner} testID="plans-launch-banner">
      <Glyph color={colors.text} name={scarce ? "flame" : "tag"} size={18} strokeWidth={1.7} />
      <Text style={styles.bannerText} variant="compacto-600">
        {scarce ? scarcityLine(placesLeft) : "Oferta por tiempo limitado · 15 % en tu plan"}
      </Text>
    </View>
  );
}

export function PlansScreen({ route }: { route?: { params?: PlansParams } }) {
  const navigation = useNavigation<PlansNavigation>();
  const fetcher = useClientFetcher();
  const plans = useListPlans({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  // Follow-up 246 §5: while a payment is in review or rejected, every way
  // into Elegir plan opens that payment instead (owner, 2026-11-05: after a
  // rejection, only another receipt for the same Plan).
  // A rejected Plan that is no longer sold opens the list anyway (review of
  // FIX-043), and only the focused screen redirects: a Plans screen left under
  // the payment must not replace itself when the payment turns pending.
  const focused = useIsFocused();
  const { pending: paymentPending, standing } = usePaymentStanding(fetcher);
  // C08c2: the Plan she has, or last had, picks the tab the list opens on.
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  const blocked =
    standing.kind === "in_review" ||
    (standing.kind === "rejected" && route?.params?.rejectedPlanGone !== true);
  useEffect(() => {
    if (blocked && focused) navigation.replace("PaymentStatus");
  }, [blocked, focused, navigation]);

  const dismissClosed = () => navigation.setParams({ purchaseClosed: undefined });
  const purchaseClosed = useStickyNotice(route?.params?.purchaseClosed, dismissClosed);
  const backLabel = useBackLabel();
  const comingSoon = plans.data?.status === 200 && plans.data.data.length === 0;
  return (
    // C08m, 08Tm: what is coming keeps the ground's branch; the list of Plans does not.
    <Screen decoration={comingSoon ? "rama" : "none"} style={styles.screen}>
      <ScreenTopBar
        backLabel={backLabel}
        fullBleed
        onBack={() => navigation.goBack()}
        title={comingSoon ? comingSoonTitle : "Elige tu plan"}
      />
      {plans.isPending || paymentPending || blocked ? (
        <PlansLoading />
      ) : plans.isError || plans.data.status !== 200 ? (
        <QueryFailure label="No pudimos cargar los planes." onRetry={() => void plans.refetch()} />
      ) : plans.data.data.length === 0 ? (
        // Follow-up 338b (C08m): no Plan is visible yet, so what is coming.
        <PresaleWelcome />
      ) : (
        <PlanList
          onOpen={(planId) => navigation.navigate("PlanDetail", { planId })}
          plans={plans.data.data}
          renewal={currentPlan(view, plans.data.data)}
        />
      )}
      {purchaseClosed === null ? null : (
        <BrandToast onClose={dismissClosed} title="Compra cerrada." />
      )}
    </Screen>
  );
}

/**
 * Follow-up 332 (C08c, C08c2): the offer line, the Clase suelta anchored on
 * top, then Mensual, Bimestral and Trimestral tabs over the Plans of that
 * duration. A new client opens on Mensual, a renewal on her Plan's duration.
 */
function PlanList({
  onOpen,
  plans,
  renewal,
}: {
  onOpen: (planId: string) => void;
  plans: readonly PlanDto[];
  renewal: PlanDto | null;
}) {
  const wide = useWideScreen();
  const { single, tabs } = planCatalog(plans);
  const [chosen, setChosen] = useState<DurationKey | null>(null);
  const selected = tabs.some((tab) => tab.key === chosen)
    ? chosen
    : initialDurationTab(tabs, renewal);
  const shown = tabs.find((tab) => tab.key === selected)?.plans ?? [];
  return (
    <FadeScrollView contentContainerStyle={styles.list}>
      {plans.some((plan) => plan.listPriceCentavos !== undefined) ? (
        <LaunchBanner placesLeft={launchPlacesLeft(plans)} />
      ) : null}
      {single === null ? null : (
        <SingleClassAnchor onPress={() => onOpen(single.id)} plan={single} />
      )}
      {selected === null ? null : (
        <PlanDurationTabs onSelect={setChosen} selected={selected} tabs={tabs} />
      )}
      {wide ? (
        <TabletGrid align="flex-start" gap={spacing.md}>
          {shown.map((plan) => (
            <PlanOfferCard key={plan.id} onPress={() => onOpen(plan.id)} plan={plan} />
          ))}
        </TabletGrid>
      ) : (
        <View style={styles.cards}>
          {shown.map((plan) => (
            <PlanOfferCard key={plan.id} onPress={() => onOpen(plan.id)} plan={plan} />
          ))}
        </View>
      )}
    </FadeScrollView>
  );
}

const styles = StyleSheet.create({
  banner: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.smLg,
    paddingVertical: spacing.smLg,
  },
  bannerStrong: {
    ...surfaces.emphasis,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lgXl,
    paddingVertical: spacing.mdLg,
  },
  bannerText: { flex: 1 },
  cards: { gap: spacing.smLg },
  flameDisc: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  list: { gap: spacing.smLg, paddingBottom: spacing.xxl },
  screen: { gap: spacing.lg },
});
