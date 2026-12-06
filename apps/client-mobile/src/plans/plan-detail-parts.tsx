import type { PlanDto } from "@pilates/api-contracts";
import {
  colors,
  discountPercent,
  formatCancellationWindow,
  Glyph,
  type GlyphName,
  radii,
  illustrationAspect,
  illustrations,
  SectionTitle,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { classesIncluded } from "./plan-includes-copy";
import { Image, StyleSheet, View } from "react-native";

import { formatBolivianos } from "./plan-format";
import { planRecommendation, planValidity } from "./plan-catalog";

/**
 * Redesign C09: the price is the screen's main card, the discount as a white
 * label, the list price struck beside the price and the validity under them,
 * the white side drawing on the right. The header names the Plan.
 */
export function PlanHero({ plan }: { plan: PlanDto }) {
  const percent = discountPercent(plan);
  return (
    <View style={styles.hero} testID="plan-hero">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={illustrations.sideWhite}
        style={styles.figure}
        testID="plan-hero-figure"
      />
      {percent === null ? null : (
        <View style={styles.pill}>
          <Text variant="pastilla">{`${percent} % de descuento`}</Text>
        </View>
      )}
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
      <Text tone="onDark" variant="compacto">
        {planValidity(plan)}
      </Text>
    </View>
  );
}

/**
 * C09's «Qué incluye» as icon rows instead of paragraphs. «en cualquier
 * sucursal» only from the second active Branch (walkthrough finding 50).
 * «presenciales» tells App Review the Plan is a service used at the studio,
 * paid outside the App Store (3.1.3(e)), not digital content.
 */
export function PlanIncludes({
  activeBranchCount,
  cancellationWindowMinutes,
  plan,
}: {
  activeBranchCount: number | undefined;
  cancellationWindowMinutes: number | undefined;
  plan: PlanDto;
}) {
  const classes = classesIncluded(plan.classAllowance, activeBranchCount);
  const recommendation = planRecommendation(plan);
  return (
    <View>
      <SectionTitle>Qué incluye</SectionTitle>
      {/* Redesign C09: icon and words, nothing to tap, compact rows without dividers. */}
      <View style={styles.includes} testID="plan-includes">
        <Fact icon="calendar" text={classes} />
        {cancellationWindowMinutes === undefined ? null : (
          <Fact
            icon="undo"
            text={`Cancela y vuelve a tu plan hasta ${formatCancellationWindow(cancellationWindowMinutes)} antes`}
          />
        )}
        <Fact icon="sun" text={`${plan.durationDays} días desde la fecha de inicio`} />
        {/* Follow-up 334 (C09, 09T): advice the studio sets, never a limit (ADR-0016). */}
        {recommendation === null ? null : (
          <Fact icon="clock" text={`Recomendado: ${recommendation}`} />
        )}
      </View>
    </View>
  );
}

function Fact({ icon, text }: { icon: GlyphName; text: string }) {
  return (
    <View style={styles.fact}>
      <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.5} />
      <Text style={styles.factText} variant="compacto">
        {text}
      </Text>
    </View>
  );
}

function BreakdownRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.rowLabel} variant="cuerpo">
        {label}
      </Text>
      <Text variant="titulo-fila">{value}</Text>
    </View>
  );
}

/** C09's «Desglose»: a white card with the list price, the discount, and the total in `cifra`. */
export function PlanBreakdown({ plan }: { plan: PlanDto }) {
  const percent = discountPercent(plan);
  const list = plan.listPriceCentavos ?? plan.priceCentavos;
  return (
    <View>
      <SectionTitle>Desglose</SectionTitle>
      <View style={styles.group}>
        <BreakdownRow label="Precio del plan" value={formatBolivianos(list)} />
        {percent === null ? null : (
          <>
            <View style={styles.hairline} />
            <BreakdownRow
              label={`Descuento ${percent} %`}
              value={`−${formatBolivianos(list - plan.priceCentavos)}`}
            />
          </>
        )}
        <View style={styles.hairline} />
        <View style={styles.row}>
          <Text style={styles.rowLabel} variant="titulo-fila">
            Total
          </Text>
          <Text variant="cifra">{formatBolivianos(plan.priceCentavos)}</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { alignItems: "center", flexDirection: "row", gap: spacing.smLg, minHeight: 28 },
  factText: { flex: 1 },
  figure: {
    height: 132 / illustrationAspect.side,
    opacity: 0.9,
    position: "absolute",
    right: -10,
    top: spacing.smd,
    width: 132,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  includes: { ...surfaces.card, paddingHorizontal: spacing.mdLg, paddingVertical: spacing.smd },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.mdLg },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.smd,
    overflow: "hidden",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.lg,
  },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderRadius: radii.control,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  prices: { alignItems: "baseline", flexDirection: "row", gap: spacing.smLg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 40,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: 7,
  },
  rowLabel: { flex: 1 },
});
