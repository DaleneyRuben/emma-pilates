import {
  useGetCurrentClientSubscription,
  useListPlans,
  type PlanDto,
} from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  describePlanCardLabel,
  Glyph,
  illustrations,
  QueryFailure,
  radii,
  Screen,
  ScreenTopBar,
  StateScreen,
  SectionTitle,
  spacing,
  surfaces,
  TabletGrid,
  Text,
  useWideScreen,
} from "@pilates/mobile-core";
import { useIsFocused, useNavigation } from "@react-navigation/native";
import { Fragment, useEffect } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { usePaymentStanding } from "../payments/payment-standing";
import { formatBolivianos } from "./plan-format";
import { PlanRenewalHero, planToRenew } from "./plan-renewal-hero";
import { PlansLoading } from "./plans-loading";

/** Set when «Subir otro comprobante» found the rejected Plan no longer sold. */
export type PlansParams = { rejectedPlanGone?: true };

type PlansNavigation = {
  goBack: () => void;
  navigate: (screen: "PlanDetail", params: { planId: string }) => void;
  replace: (screen: "PaymentStatus") => void;
};

/** «Válido por 30 días»: the Plan is valid, whatever its classes (FIX-082). */
export function planValidity(plan: Pick<PlanDto, "durationDays">): string {
  return `Válido por ${plan.durationDays} días`;
}

/** C08's terms line: «Válido por 30 días», or «Válido por 60 días · hasta 3 por semana». */
export function planRowTerms(plan: Pick<PlanDto, "durationDays" | "weeklyClassCap">) {
  if (plan.weeklyClassCap !== null) {
    return `${planValidity(plan)} · hasta ${plan.weeklyClassCap} por semana`;
  }
  return planValidity(plan);
}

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
 * white card with a plain icon; the strong tone is the screen's one 600
 * hero, so it stays white under the Plan to renew (C3 A).
 */
function LaunchBanner({ placesLeft, quiet }: { placesLeft: number | null; quiet: boolean }) {
  const scarce = placesLeft !== null;
  const strong = scarce && !quiet;
  if (strong) {
    // Redesign C08b: the count is the screen's main card, the flame on a white disc.
    return (
      <View accessibilityRole="text" style={styles.bannerStrong} testID="plans-launch-banner">
        <View style={styles.flameDisc}>
          <Glyph color={colors.text} name="flame" size={22} strokeWidth={1.7} />
        </View>
        <Text style={styles.bannerText} tone="onDark" variant="titulo-lista">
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

// Redesign C08: the name first with the price on its line (the list price
// struck beside it), the validity under it on the row's whole width.
function PlanRow({ plan, onPress }: { plan: PlanDto; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={describePlanCardLabel(plan)}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={`plan-card-${plan.id}`}
    >
      <View style={styles.rowBody}>
        <View style={styles.rowTop}>
          <Text style={styles.rowName} variant="titulo-fila">
            {plan.name}
          </Text>
          {plan.listPriceCentavos === undefined ? null : (
            <Text strike variant="secundario">
              {formatBolivianos(plan.listPriceCentavos)}
            </Text>
          )}
          <Text variant="titulo-lista">{formatBolivianos(plan.priceCentavos)}</Text>
        </View>
        <Text variant="secundario">{planRowTerms(plan)}</Text>
      </View>
      <Chevron size={16} strokeWidth={1.7} tone="muted" />
    </Pressable>
  );
}

/**
 * 08T: on a tablet each Plan is its own white card, two to a row of equal
 * height, the price at the card's foot.
 */
function PlanCard({ plan, onPress }: { plan: PlanDto; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={describePlanCardLabel(plan)}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      testID={`plan-card-${plan.id}`}
    >
      <View style={styles.rowBody}>
        <Text variant="titulo-fila">{plan.name}</Text>
        <Text variant="secundario">{planRowTerms(plan)}</Text>
      </View>
      <View style={styles.cardPrices}>
        <Text variant="cifra">{formatBolivianos(plan.priceCentavos)}</Text>
        {plan.listPriceCentavos === undefined ? null : (
          <Text strike variant="secundario">
            {formatBolivianos(plan.listPriceCentavos)}
          </Text>
        )}
      </View>
    </Pressable>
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
  // C3 A: the Plan she has, or last had, goes on top to renew.
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const view = subscription.data?.status === 200 ? subscription.data.data : null;
  const blocked =
    standing.kind === "in_review" ||
    (standing.kind === "rejected" && route?.params?.rejectedPlanGone !== true);
  useEffect(() => {
    if (blocked && focused) navigation.replace("PaymentStatus");
  }, [blocked, focused, navigation]);

  const backLabel = useBackLabel();
  return (
    <Screen style={styles.screen}>
      <ScreenTopBar
        backLabel={backLabel}
        fullBleed
        onBack={() => navigation.goBack()}
        title="Elige tu plan"
      />
      {plans.isPending || paymentPending || blocked ? (
        <PlansLoading />
      ) : plans.isError || plans.data.status !== 200 ? (
        <QueryFailure label="No pudimos cargar los planes." onRetry={() => void plans.refetch()} />
      ) : plans.data.data.length === 0 ? (
        <StateScreen
          illustration={illustrations.side}
          layout="ground"
          title="Por ahora no hay planes disponibles."
        />
      ) : (
        <PlanList
          onOpen={(planId) => navigation.navigate("PlanDetail", { planId })}
          plans={plans.data.data}
          renewal={planToRenew(view, plans.data.data)}
        />
      )}
    </Screen>
  );
}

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
  const others = plans.filter((plan) => plan.id !== renewal?.id);
  const banner = plans.some((plan) => plan.listPriceCentavos !== undefined) ? (
    <LaunchBanner placesLeft={launchPlacesLeft(plans)} quiet={renewal !== null} />
  ) : null;
  return (
    <ScrollView contentContainerStyle={styles.list}>
      {renewal === null ? (
        banner
      ) : (
        <PlanRenewalHero onRenew={() => onOpen(renewal.id)} plan={renewal} />
      )}
      {others.length === 0 ? null : (
        <View>
          {renewal === null ? null : <SectionTitle>Otros planes</SectionTitle>}
          {wide ? (
            <TabletGrid gap={spacing.mdLg}>
              {others.map((plan) => (
                <PlanCard key={plan.id} onPress={() => onOpen(plan.id)} plan={plan} />
              ))}
            </TabletGrid>
          ) : (
            <View style={styles.group}>
              {others.map((plan, index) => (
                <Fragment key={plan.id}>
                  {index === 0 ? null : <View style={styles.hairline} />}
                  <PlanRow onPress={() => onOpen(plan.id)} plan={plan} />
                </Fragment>
              ))}
            </View>
          )}
        </View>
      )}
      {renewal === null ? null : banner}
    </ScrollView>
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
  card: { ...surfaces.card, flex: 1, gap: spacing.smLg, padding: spacing.lgXl },
  cardPrices: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.smLg,
    marginTop: "auto",
  },
  group: { ...surfaces.card, overflow: "hidden" },
  flameDisc: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.md },
  list: { gap: spacing.md, paddingBottom: spacing.xxl },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 54,
    paddingLeft: spacing.mdLg,
    paddingRight: spacing.md,
    paddingVertical: 7,
  },
  rowBody: { flex: 1, gap: 1 },
  rowName: { flex: 1 },
  rowTop: { alignItems: "baseline", flexDirection: "row", gap: spacing.sm },
  screen: { gap: spacing.lg },
});
