import type { FreezeReviewDto } from "@pilates/api-contracts";
import { colors, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { PauseHero } from "../health-pause/pause-parts";
import { freezePlanEndRow, freezeRequestLine } from "./freeze-format";

/**
 * E9 A (owner 2026-11-19): the Client with her photo or initials, what she
 * asks for with the days counted, then Plan / Vencería / Motivo, and the
 * refusal reason once refused. Board E-D09 (audit SC-02): a 600 hero with the
 * white disc, the name in Lora 24 (`cifra`) and the request in white
 * `compacto`, then a block between lines of rows (keys `compacto`, values
 * `compacto-600`) split by 100 hairlines.
 */
export function FreezeReviewCard({ freeze }: { freeze: FreezeReviewDto }) {
  const planEnd = freezePlanEndRow(freeze);
  const rows = [
    { label: "Plan", value: freeze.planName },
    ...(planEnd === undefined ? [] : [planEnd]),
    { label: "Motivo", value: freeze.reason },
    // FIX-091 stores why a freeze was refused; E9 says it on a refused one.
    ...(freeze.state === "refused" && freeze.refusalReason
      ? [{ label: "Motivo del rechazo", value: freeze.refusalReason }]
      : []),
  ];
  return (
    <View style={styles.stack} testID="freeze-review-card">
      <PauseHero
        lines={[freezeRequestLine(freeze)]}
        name={freeze.clientName}
        photo={freeze.clientPhoto}
        testID="freeze-review-hero"
      />
      <View style={styles.data} testID="freeze-review-data">
        {rows.map((row, index) => (
          <View
            accessibilityLabel={`${row.label}: ${row.value}`}
            accessible
            key={row.label}
            style={[styles.row, index > 0 && styles.divided]}
          >
            <Text variant="compacto">{row.label}</Text>
            <Text style={styles.value} variant="compacto-600">
              {row.value}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  data: surfaces.card,
  divided: { borderTopColor: colors.hairline, borderTopWidth: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 44,
    paddingVertical: spacing.md,
  },
  stack: { gap: spacing.md },
  value: { flexShrink: 1, textAlign: "right" },
});
