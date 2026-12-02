import type { ClientSubscriptionDto, PlanDto } from "@pilates/api-contracts";
import { colors, radii, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { formatBolivianos } from "./plan-format";

/**
 * C3 A: the Plan to renew is the one of her current Subscription, or of the
 * last one once it expired, while it is still sold. The summary names it by
 * its snapshot, so the match is by name (FIX-082). A Guest Pass is no Plan.
 */
export function planToRenew(
  view: ClientSubscriptionDto | null,
  plans: readonly PlanDto[],
): PlanDto | null {
  const summary = view?.subscription;
  if (view === null || view.status === "none" || summary == null) return null;
  if (summary.guestPass !== undefined) return null;
  return plans.find((plan) => plan.name === summary.planName) ?? null;
}

/** «90 días · hasta 3 por semana», or «30 días» without a Weekly Cap. */
export function planHeroTerms(plan: Pick<PlanDto, "durationDays" | "weeklyClassCap">) {
  const days = `${plan.durationDays} días`;
  return plan.weeklyClassCap === null ? days : `${days} · hasta ${plan.weeklyClassCap} por semana`;
}

function eyebrow(plan: PlanDto) {
  if (plan.listPriceCentavos === undefined || plan.listPriceCentavos === 0) {
    return "Renueva tu plan";
  }
  const percent = Math.round((1 - plan.priceCentavos / plan.listPriceCentavos) * 100);
  return percent > 0 ? `Renueva tu plan · ${percent} % menos` : "Renueva tu plan";
}

/**
 * Redesign C08r: the screen's main card. Her Plan, its terms, the price with
 * the list price under it, and «Renovar este plan» as a small white button
 * beside the price.
 */
export function PlanRenewalHero({ plan, onRenew }: { plan: PlanDto; onRenew: () => void }) {
  return (
    <View style={styles.card} testID={`plan-renewal-${plan.id}`}>
      <Text tone="onDark" variant="etiqueta">
        {eyebrow(plan)}
      </Text>
      <Text style={styles.title} tone="onDark" variant="titulo-seccion">
        {plan.name}
      </Text>
      <Text tone="onDark" variant="compacto">
        {planHeroTerms(plan)}
      </Text>
      <View style={styles.foot}>
        <View style={styles.prices}>
          <Text tone="onDark" variant="cifra-grande">
            {formatBolivianos(plan.priceCentavos)}
          </Text>
          {plan.listPriceCentavos === undefined ? null : (
            <Text strike tone="onDark" variant="secundario">
              {formatBolivianos(plan.listPriceCentavos)}
            </Text>
          )}
        </View>
        <Pressable
          accessibilityLabel="Renovar este plan"
          accessibilityRole="button"
          onPress={onRenew}
          style={({ pressed }) => [styles.button, pressed && styles.pressed]}
          testID={`plan-renew-${plan.id}`}
        >
          <Text variant="boton-chico">Renovar este plan</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.onEmphasis,
    borderRadius: radii.button,
    flexShrink: 0,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.lg,
  },
  card: {
    ...surfaces.emphasis,
    gap: spacing.xs,
    paddingBottom: spacing.lg,
    paddingLeft: spacing.xlSm,
    paddingRight: spacing.lgXl,
    paddingTop: spacing.xlSm,
  },
  foot: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  pressed: { opacity: 0.85 },
  prices: { gap: spacing.xxs },
  title: { marginTop: spacing.xxs },
});
