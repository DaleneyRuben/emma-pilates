import type { PlanDto } from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  describePlanCardLabel,
  Glyph,
  ListRow,
  radii,
  shadows,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import {
  type DurationKey,
  type DurationTab,
  planCardTerms,
  planCardTitle,
  pricePerClass,
} from "./plan-catalog";
import { formatBolivianos } from "./plan-format";

/**
 * C08c's anchor above the tabs: «¿Solo quieres probar?» and the Clase suelta
 * with its price and days from the Plan itself; it opens like any Plan.
 */
export function SingleClassAnchor({ onPress, plan }: { onPress: () => void; plan: PlanDto }) {
  return (
    <View style={styles.anchor}>
      <ListRow
        detail={`Clase suelta · ${formatBolivianos(plan.priceCentavos)} · ${plan.durationDays} días`}
        lead={
          <View style={styles.disc}>
            <Glyph color={colors.text} name="calendar" size={20} strokeWidth={1.7} />
          </View>
        }
        onPress={onPress}
        testID={`plan-card-${plan.id}`}
        title="¿Solo quieres probar?"
      />
    </View>
  );
}

/** C08c's Mensual, Bimestral and Trimestral: a white pill track, the chosen one 600. */
export function PlanDurationTabs({
  onSelect,
  selected,
  tabs,
}: {
  onSelect: (key: DurationKey) => void;
  selected: DurationKey;
  tabs: readonly DurationTab[];
}) {
  return (
    <View accessibilityRole="tablist" style={styles.track} testID="plan-duration-tabs">
      {tabs.map((tab) => {
        const isSelected = tab.key === selected;
        return (
          <Pressable
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            accessibilityState={{ selected: isSelected }}
            key={tab.key}
            onPress={() => onSelect(tab.key)}
            style={[styles.segment, isSelected && styles.segmentSelected]}
            testID={`plan-tab-${tab.key}`}
          >
            <Text tone={isSelected ? "onDark" : "ink"} variant="boton-chico">
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * C08c's Plan card: its classes and the recommendation on the left; the struck list
 * price, the price and the price per class on the right; a chevron. Style A
 * draws a badge as a 600 band on top of a card with a 600 border.
 */
export function PlanOfferCard({
  onPress,
  plan,
  wide = false,
}: {
  onPress: () => void;
  plan: PlanDto;
  /** 08T: two cards to a row of equal height on a tablet. */
  wide?: boolean;
}) {
  const badge = plan.badge?.trim() ? plan.badge.trim() : null;
  const terms = planCardTerms(plan);
  const body = (
    <View style={styles.body}>
      <View style={styles.names}>
        <Text variant="titulo-fila">{planCardTitle(plan)}</Text>
        {terms === null ? null : <Text variant="secundario">{terms}</Text>}
      </View>
      <View style={styles.prices}>
        <View style={styles.priceLine}>
          {plan.listPriceCentavos === undefined ? null : (
            <Text strike variant="secundario">
              {formatBolivianos(plan.listPriceCentavos)}
            </Text>
          )}
          <Text variant="titulo-lista">{formatBolivianos(plan.priceCentavos)}</Text>
        </View>
        <Text variant="compacto-600">{pricePerClass(plan)}</Text>
      </View>
      <Chevron size={16} strokeWidth={1.7} tone="muted" />
    </View>
  );
  return (
    <Pressable
      accessibilityLabel={describePlanCardLabel(plan)}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        badge !== null && styles.cardBadged,
        wide && styles.cardWide,
        pressed && styles.pressed,
      ]}
      testID={`plan-card-${plan.id}`}
    >
      {badge === null ? null : (
        <View style={styles.band} testID={`plan-badge-${plan.id}`}>
          <Glyph color={colors.onEmphasis} name="heart" size={15} strokeWidth={1.7} />
          <Text tone="onDark" variant="etiqueta">
            {badge}
          </Text>
        </View>
      )}
      {body}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  anchor: { ...surfaces.card, overflow: "hidden" },
  band: {
    alignItems: "center",
    backgroundColor: colors.primary,
    flexDirection: "row",
    gap: spacing.smd,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smd,
  },
  body: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 64,
    paddingLeft: spacing.mdLg,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
  },
  card: { ...surfaces.card, overflow: "hidden" },
  // Style A: the 600 border and a deeper shadow mark the badged Plan.
  cardBadged: {
    borderColor: colors.primary,
    borderWidth: 2,
    boxShadow: "0 8px 18px -10px rgba(147,97,93,0.7)",
  },
  cardWide: { flex: 1 },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  names: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  pressed: { opacity: 0.7 },
  priceLine: { alignItems: "baseline", flexDirection: "row", gap: spacing.smd },
  prices: { alignItems: "flex-end", gap: spacing.xxs },
  segment: {
    alignItems: "center",
    borderRadius: radii.pill,
    flex: 1,
    justifyContent: "center",
    minHeight: 44,
  },
  segmentSelected: { backgroundColor: colors.primary },
  track: {
    ...shadows.disc,
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    flexDirection: "row",
    padding: spacing.xs,
  },
});
