import type { ClientSubscriptionSummaryDto } from "@pilates/api-contracts";
import { colors, PlanRing, SectionTitle, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

import { formatCivilDate } from "../home/home-format";
import { planCount } from "../home/plan-classes";

/** C12b: an ended plan is a white card with its ring at 0. */
export function SubscriptionHero({
  subscription,
  voidedOn,
}: {
  subscription: ClientSubscriptionSummaryDto;
  /** Follow-up 331 (C8): the day its sale was voided. */
  voidedOn?: string;
}) {
  const { left, of } = planCount(subscription, "expired");
  return (
    <View style={styles.ended} testID="subscription-hero">
      <Text style={styles.name} variant="titulo-fila">
        {`Último plan · ${subscription.planName}`}
      </Text>
      <View style={styles.count}>
        <PlanRing left={left} of={of} />
        <View style={styles.countText}>
          <Text variant="titulo-fila">clases disponibles</Text>
          <Text variant="compacto">
            {voidedOn === undefined
              ? `Venció el ${formatCivilDate(subscription.endsOn)}`
              : `Compra anulada el ${formatCivilDate(voidedOn)}`}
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

const styles = StyleSheet.create({
  count: { alignItems: "center", flexDirection: "row", gap: spacing.mdLg },
  countText: { flex: 1, gap: 3 },
  ended: {
    ...surfaces.outlined,
    gap: spacing.md,
    paddingHorizontal: spacing.lgXl,
    paddingVertical: spacing.lg,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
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
