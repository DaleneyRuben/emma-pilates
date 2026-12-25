import type { FreezeReviewDto } from "@pilates/api-contracts";
import { colors, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { freezeEffectRows } from "../health-pause/health-pause-copy";
import { EffectLine, PauseHero } from "../health-pause/pause-parts";
import { freezePlanEndRow, freezeRequestLine } from "./freeze-format";

/**
 * E9 A (owner 2026-11-19): the Client with her photo or initials, what she
 * asks for with the days counted, then Plan / Vencería / Motivo, and the
 * refusal reason once refused. Board E-D09 (audit SC-02): a 600 hero with the
 * white disc, the name in Lora 24 (`cifra`) and the request in white
 * `compacto`, then a block between lines of rows (keys `compacto`, values
 * `compacto-600`) split by 100 hairlines.
 */
export function FreezeReviewCard({
  freeze,
  refusalReasonShown = true,
}: {
  freeze: FreezeReviewDto;
  /** False where the notice under the card already says it (E-D09b4). */
  refusalReasonShown?: boolean;
}) {
  const planEnd = freezePlanEndRow(freeze);
  const facts = [
    { label: "Plan", value: freeze.planName },
    ...(planEnd === undefined ? [] : [planEnd]),
  ];
  const reasons = [
    { label: "Motivo", value: freeze.reason },
    // FIX-091 stores why a freeze was refused; E9 says it on a refused one.
    ...(refusalReasonShown && freeze.state === "refused" && freeze.refusalReason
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
        {facts.map((row, index) => (
          <DataRow divided={index > 0} key={row.label} row={row} />
        ))}
        {/* E-D09d: between where the plan ends and why she asks. */}
        {freezeEffectRows(freeze).map((row) => (
          <EffectLine key={row.title} row={row} style={styles.divided} />
        ))}
        {reasons.map((row) => (
          <DataRow divided key={row.label} row={row} />
        ))}
      </View>
    </View>
  );
}

function DataRow({ divided, row }: { divided: boolean; row: { label: string; value: string } }) {
  return (
    <View
      accessibilityLabel={`${row.label}: ${row.value}`}
      accessible
      style={[styles.row, divided && styles.divided]}
    >
      <Text variant="compacto">{row.label}</Text>
      <Text style={styles.value} variant="compacto-600">
        {row.value}
      </Text>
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
