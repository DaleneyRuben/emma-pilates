import type { PlanDto } from "@pilates/api-contracts";
import {
  colors,
  discountPercent,
  formatCancellationWindow,
  Glyph,
  type GlyphName,
  SectionTitle,
  spacing,
  surfaces,
  Text,
  joinedCard,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { cancelUntilLead } from "../booking/cancellation-deadline";
import { planRecommendation } from "./plan-catalog";
import { formatBolivianos } from "./plan-format";
import { branchesIncluded } from "./plan-includes-copy";

/**
 * C09's «Qué incluye» as icon rows instead of paragraphs. Round 2: the title
 * says the classes, so the first row is «En cualquier sucursal», only from
 * the second active Branch (walkthrough finding 50).
 */
export function PlanIncludes({
  activeBranchCount,
  cancellationWindowMinutes,
  paidPlan,
  plan,
}: {
  activeBranchCount: number | undefined;
  cancellationWindowMinutes: number | undefined;
  /**
   * AFT-016: a guest or a client without a Plan has no plan to return a class
   * to. Unknown (her plan is not read yet, or failed): no cancel line.
   */
  paidPlan: boolean | undefined;
  plan: PlanDto;
}) {
  const branches = branchesIncluded(activeBranchCount);
  const recommendation = planRecommendation(plan);
  return (
    <View>
      <SectionTitle gap={spacing.sm}>Qué incluye</SectionTitle>
      {/* Redesign C09: icon and words, nothing to tap, compact rows without dividers. */}
      <View style={styles.includes} testID="plan-includes">
        {branches === null ? null : <Fact icon="calendar" text={branches} />}
        {cancellationWindowMinutes === undefined || paidPlan === undefined ? null : (
          <Fact
            icon="undo"
            text={`${cancelUntilLead(paidPlan)} ${formatCancellationWindow(cancellationWindowMinutes)} antes`}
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

/**
 * C09's «Desglose»: between lines, the list price, the discount, and the
 * total in `cifra`. Round 2 (C09s): without a discount, only the total.
 */
export function PlanBreakdown({
  joined,
  plan,
}: {
  /** The lone total stands this far under a block that ends in a line: they share it. */
  joined?: number;
  plan: PlanDto;
}) {
  const percent = discountPercent(plan);
  const list = plan.listPriceCentavos ?? plan.priceCentavos;
  const total = (
    <View style={styles.row}>
      <Text style={styles.rowLabel} variant="titulo-fila">
        Total
      </Text>
      <Text variant="cifra">{formatBolivianos(plan.priceCentavos)}</Text>
    </View>
  );
  if (percent === null) {
    return (
      <View style={[styles.group, joined !== undefined && joinedCard(joined)]} testID="plan-total">
        {total}
      </View>
    );
  }
  return (
    <View>
      <SectionTitle gap={spacing.sm}>Desglose</SectionTitle>
      <View style={styles.group}>
        <BreakdownRow label="Precio del plan" value={formatBolivianos(list)} />
        <View style={styles.hairline} />
        <BreakdownRow
          label={`Descuento ${percent} %`}
          value={`−${formatBolivianos(list - plan.priceCentavos)}`}
        />
        <View style={styles.hairline} />
        {total}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fact: { alignItems: "center", flexDirection: "row", gap: spacing.smLg, minHeight: 32 },
  factText: { flex: 1 },
  group: { ...surfaces.card, overflow: "hidden" },
  includes: { ...surfaces.card, paddingVertical: spacing.smd },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 40,
    paddingVertical: 7,
  },
  rowLabel: { flex: 1 },
});
