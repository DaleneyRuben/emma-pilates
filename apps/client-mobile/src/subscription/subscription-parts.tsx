import type { ClientSubscriptionSummaryDto } from "@pilates/api-contracts";
import {
  colors,
  illustrationAspect,
  illustrations,
  PlanRing,
  radii,
  SectionTitle,
  shadows,
  spacing,
  StatePill,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Fragment } from "react";
import { Image, StyleSheet, View } from "react-native";

import { formatCivilDate } from "../home/home-format";
import { planClasses } from "../home/plan-classes";

// FIX-089: the state in words, «Por vencer» included (Rosa Emma C12n:
// `pastilla`, white on the hero). FIX-090: an ended plan reads «Plan vencido».
const statusLabels = {
  active: "Activo",
  expiring_soon: "Por vencer",
  expired: "Plan vencido",
} as const;

/**
 * «Clases extra: 1 · Campaña» → «campaña»; «Clases extra: 2 · 1 de invitación
 * · 1 de campaña» → «1 de invitación, 1 de campaña»: where they come from.
 */
function extraOrigin(line: string | null | undefined): string | null {
  const origins = line?.split(" · ").slice(1) ?? [];
  return origins.length === 0 ? null : origins.join(", ").toLowerCase();
}

/**
 * C12's plan card (Rosa Emma C12, C12n, C12b): the screen's 600 hero with the
 * name and its state in words, the classes left in `cifra-grande`, and one line
 * with where they come from and the end. An ended plan is a white card, since
 * «Comprar un plan» is then the screen's solid block.
 */
export function SubscriptionHero({
  paused = false,
  status,
  subscription,
  voidedOn,
}: {
  /** Follow-up 331 (C3): an observed payment holds the Plan. */
  paused?: boolean;
  status: keyof typeof statusLabels;
  subscription: ClientSubscriptionSummaryDto;
  /** Follow-up 331 (C8): the day its sale was voided. */
  voidedOn?: string;
}) {
  const expired = status === "expired";
  // Walkthrough n.º 61: live extra classes count with the Plan's own.
  const { left, breakdown } = expired ? { left: 0, breakdown: null } : planClasses(subscription);
  const origin = extraOrigin(subscription.extraClassesLine);
  const end =
    voidedOn === undefined
      ? `${expired ? "venció" : "vence"} el ${formatCivilDate(subscription.endsOn)}`
      : `compra anulada el ${formatCivilDate(voidedOn)}`;
  const detail =
    breakdown === null
      ? end.charAt(0).toUpperCase() + end.slice(1)
      : `${breakdown}${origin === null ? "" : ` (${origin})`} · ${end}`;
  const of = subscription.originalClassAllowance + (expired ? 0 : (subscription.extraClasses ?? 0));
  const name = expired ? `Último plan · ${subscription.planName}` : subscription.planName;
  const label = expired ? "clases disponibles" : "clases restantes";
  if (expired) {
    // Redesign C12b: an ended plan is a white card with its ring at 0.
    return (
      <View style={styles.ended} testID="subscription-hero">
        <View style={styles.between}>
          <Text style={styles.name} variant="titulo-fila">
            {name}
          </Text>
          {voidedOn === undefined ? (
            <StatePill tone="outline">{statusLabels[status]}</StatePill>
          ) : (
            <StatePill tone="soft">Anulada</StatePill>
          )}
        </View>
        <View style={styles.count}>
          <PlanRing left={0} of={of} />
          <View style={styles.countText}>
            <Text variant="titulo-fila">{label}</Text>
            <Text variant="compacto">{detail}</Text>
          </View>
        </View>
      </View>
    );
  }
  // Redesign C12: the main card, the ring on a white disc, the white plank on the right.
  return (
    <View style={styles.hero} testID="subscription-hero">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={illustrations.plankWhite}
        style={styles.figure}
      />
      <View style={styles.between}>
        <Text style={styles.name} tone="onDark" variant="titulo-seccion">
          {name}
        </Text>
        {paused ? (
          <StatePill tone="soft">En pausa</StatePill>
        ) : (
          <View style={styles.pill}>
            <Text variant="pastilla">{statusLabels[status]}</Text>
          </View>
        )}
      </View>
      <View style={[styles.count, styles.countOnHero]} testID="subscription-hero-count">
        <View style={styles.ringDisc}>
          <PlanRing left={left} of={of} />
        </View>
        <View style={styles.countText}>
          <Text tone="onDark" variant="titulo-fila">
            {label}
          </Text>
          <Text tone="onDark" variant="compacto">
            {detail}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** A white card of label and value rows, such as C12's «Detalles». */
export function DetailRows({
  rows,
  title,
}: {
  rows: readonly (readonly [string, string])[];
  title: string;
}) {
  return (
    <View>
      <SectionTitle>{title}</SectionTitle>
      <View style={styles.group} testID={`detail-rows-${title}`}>
        {rows.map(([label, value], index) => (
          <Fragment key={label}>
            {index === 0 ? null : <View style={styles.hairline} />}
            <View style={styles.row}>
              <Text style={styles.label} variant="compacto">
                {label}
              </Text>
              <Text style={styles.value} variant="compacto-600">
                {value}
              </Text>
            </View>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

// C12's white plank: 118 pt wide, 22 of them past the card's right edge.
const FIGURE_WIDTH = 118;
const FIGURE_OVERHANG = 22;

const styles = StyleSheet.create({
  between: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  count: { alignItems: "center", flexDirection: "row", gap: spacing.mdLg },
  // Item 10 (owner): the count runs up to the white plank, not a fixed 240 pt, so a wide
  // card or a big font scale keeps «vence el mar 26 ene» whole.
  countOnHero: { paddingRight: FIGURE_WIDTH - FIGURE_OVERHANG - spacing.xlSm },
  countText: { flex: 1, gap: 3 },
  ended: {
    ...surfaces.card,
    gap: spacing.md,
    paddingHorizontal: spacing.lgXl,
    paddingVertical: spacing.lg,
  },
  figure: {
    height: FIGURE_WIDTH / illustrationAspect.plank,
    opacity: 0.9,
    position: "absolute",
    right: -FIGURE_OVERHANG,
    top: 62,
    width: FIGURE_WIDTH,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.mdLg },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.md,
    overflow: "hidden",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.lgXl,
  },
  pill: {
    backgroundColor: colors.card,
    borderRadius: radii.control,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  ringDisc: {
    ...shadows.disc,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 42,
    height: 84,
    justifyContent: "center",
    width: 84,
  },
  label: { flex: 1 },
  name: { flexShrink: 1 },
  // Redesign kit `facts`: key in compacto, value in compacto-600, 12 by 14.
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  value: { flexShrink: 1, textAlign: "right" },
});
