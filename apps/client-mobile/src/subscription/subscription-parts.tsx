import type { ClientSubscriptionSummaryDto } from "@pilates/api-contracts";
import {
  colors,
  illustrationAspect,
  illustrations,
  PlanRing,
  SectionTitle,
  spacing,
  StatePill,
  surfaces,
  Text,
  figureOnRose,
} from "@pilates/mobile-core";
import { Fragment } from "react";
import { Image, StyleSheet, View } from "react-native";

import { formatCivilDate } from "../home/home-format";
import { planCount } from "../home/plan-classes";
import { planToStartLabel } from "../home/plan-to-start-card";
import { pausedPlanLabel } from "./pause-copy";

// FIX-089: the state in words, «Por vencer» included (Rosa Emma C12n:
// a plain label on the rose card). Round 2 C12b/C12t: an ended plan has no tag,
// since «Venció el …» or «Compra anulada el …» already says it.
const statusLabels = {
  active: "Activo",
  expiring_soon: "Por vencer",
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
  held = false,
  paused = false,
  startsLater = false,
  status,
  subscription,
  voidedOn,
}: {
  /** Follow-up 331 (C3): an observed payment holds the Plan. */
  held?: boolean;
  /** Follow-up 347, rule 46: a pause of either kind runs today (C12e, C12z). */
  paused?: boolean;
  /** Boards I1-plan: paid, and its first day is still ahead. */
  startsLater?: boolean;
  status: keyof typeof statusLabels | "expired";
  subscription: ClientSubscriptionSummaryDto;
  /** Follow-up 331 (C8): the day its sale was voided. */
  voidedOn?: string;
}) {
  const expired = status === "expired";
  // Walkthrough n.º 61: live extra classes count with the Plan's own.
  const { breakdown, left, of } = planCount(subscription, status);
  const origin = extraOrigin(subscription.extraClassesLine);
  const end = startsLater
    ? `empieza el ${formatCivilDate(subscription.startsOn)}`
    : voidedOn === undefined
      ? `${expired ? "venció" : "vence"} el ${formatCivilDate(subscription.endsOn)}`
      : `compra anulada el ${formatCivilDate(voidedOn)}`;
  const detail =
    breakdown === null
      ? end.charAt(0).toUpperCase() + end.slice(1)
      : `${breakdown}${origin === null ? "" : ` (${origin})`} · ${end}`;
  const name = expired ? `Último plan · ${subscription.planName}` : subscription.planName;
  const label = expired ? "clases disponibles" : "clases restantes";
  if (expired) {
    // Redesign C12b: an ended plan is a white card with its ring at 0.
    return (
      <View style={styles.ended} testID="subscription-hero">
        <Text style={styles.name} variant="titulo-fila">
          {name}
        </Text>
        <View style={styles.count}>
          <PlanRing left={left} of={of} />
          <View style={styles.countText}>
            <Text variant="titulo-fila">{label}</Text>
            <Text variant="compacto">{detail}</Text>
          </View>
        </View>
      </View>
    );
  }
  // Redesign C12: the main card, the cacao ring with no disc, the plank on the right.
  return (
    <View style={styles.hero} testID="subscription-hero">
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={illustrations.plankWhite}
        style={styles.figure}
      />
      <View
        style={status === "expiring_soon" ? styles.over : styles.between}
        testID="subscription-hero-title"
      >
        <Text style={styles.name} tone="onRose" variant="titulo-seccion">
          {name}
        </Text>
        {/* C12s: beside a long name no label fits, and the card below says it. */}
        {held ? null : (
          <StatePill tone="onRose">
            {startsLater ? planToStartLabel : paused ? pausedPlanLabel : statusLabels[status]}
          </StatePill>
        )}
      </View>
      <View style={[styles.count, styles.countOnHero]} testID="subscription-hero-count">
        <View style={styles.ringSpace}>
          <PlanRing left={left} of={of} onRose />
        </View>
        <View style={styles.countText}>
          <Text tone="onRose" variant="titulo-fila">
            {label}
          </Text>
          <Text tone="onRose" variant="compacto">
            {detail}
          </Text>
        </View>
      </View>
    </View>
  );
}

/** Label and value rows between lines, such as C12's «Detalles». */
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
  // C12n (344q): «Por vencer» does not fit beside the name, so it goes over it.
  over: { alignItems: "flex-start", flexDirection: "column-reverse", gap: spacing.xs },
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
    ...surfaces.outlined,
    gap: spacing.md,
    paddingHorizontal: spacing.lgXl,
    paddingVertical: spacing.lg,
  },
  figure: {
    height: FIGURE_WIDTH / illustrationAspect.plank,
    ...figureOnRose,
    position: "absolute",
    right: -FIGURE_OVERHANG,
    top: 62,
    width: FIGURE_WIDTH,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  hero: {
    ...surfaces.emphasis,
    gap: spacing.md,
    overflow: "hidden",
    paddingHorizontal: spacing.xlSm,
    paddingVertical: spacing.lgXl,
  },
  ringSpace: {
    alignItems: "center",
    height: 84,
    justifyContent: "center",
    width: 84,
  },
  // Tester item 4: the short key keeps its width; the value takes the rest,
  // so a date («jue 10 dic») is never squeezed out of its month on Android.
  label: { flexShrink: 0 },
  name: { flexShrink: 1 },
  // Redesign kit `facts`: key in compacto, value in compacto-600, flush with the lines (344s).
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  value: { flex: 1, textAlign: "right" },
});
