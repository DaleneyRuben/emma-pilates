import { formatMoney } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import { Chevron, colors, Glyph, rosa, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { type StatementStatus, paidCentavos, statementStatus, statusLine } from "./pay-ledger";
import { payPeriodHeading } from "./pay-period-heading";

// Each status keeps one icon, here and on the statement screen; its words say
// the status in the one ink (follow-up 285: never a colour of its own).
export const statusTone = {
  paid: { glyph: "check", tone: "ink" },
  unpaid: { glyph: "clock", tone: "ink" },
  // Board E-M01 (audit E26): what is not paid yet is the clock.
  open: { glyph: "clock", tone: "ink" },
  closed: { glyph: "clock", tone: "ink" },
} as const satisfies Record<StatementStatus["kind"], { glyph: string; tone: "ink" | "onDark" }>;

// Finding 111, proposal B: one compact row per statement, newest first; a
// row opens the statement's own screen.
export function PayHistory({
  onOpen,
  payments,
  selectedId = null,
  statements,
  summaryId = null,
}: {
  /** The statement the Mis pagos card names: its row says less (E-M01, E-M02). */
  summaryId?: string | null;
  /** Rule 32: the statement open beside the list (M06T) is filled rosa profundo. */
  selectedId?: string | null;
  onOpen: (statementId: string) => void;
  payments: OwnSalaryPaymentDto[];
  statements: PayStatementDto[];
}) {
  return (
    <RowCard label="Historial">
      {statements.map((statement) => {
        const { label, short } = payPeriodHeading(statement);
        const status = statementStatus(statement, payments);
        const line = statusLine(status, { inSummary: statement.id === summaryId });
        const tone = statusTone[status.kind];
        const amount = formatMoney(paidCentavos(statement, status));
        const selected = statement.id === selectedId;
        const ink = selected ? "onDark" : "ink";
        return (
          <Pressable
            accessibilityLabel={`${label}, ${line}, ${amount}`}
            accessibilityRole="button"
            accessibilityState={selected ? { selected } : undefined}
            key={statement.id}
            onPress={() => onOpen(statement.id)}
            style={({ pressed }) => [
              styles.row,
              selected && styles.selected,
              pressed && styles.pressed,
            ]}
            testID="pay-history-row"
          >
            {/* Board E-M01 (audit E26): each row starts with its state's disc. */}
            <View style={[styles.disc, selected && styles.discSelected]} testID="pay-history-disc">
              <Glyph color={colors.text} name={tone.glyph} size={20} strokeWidth={1.7} />
            </View>
            <View style={styles.body}>
              <Text tone={ink} variant="titulo-fila">
                {short}
              </Text>
              <Text tone={selected ? "onDark" : tone.tone} variant="secundario">
                {line}
              </Text>
            </View>
            <Text tone={ink} variant="titulo-lista">
              {amount}
            </Text>
            {selected ? null : <Chevron size={16} strokeWidth={1.5} tone="muted" />}
          </Pressable>
        );
      })}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xs },
  pressed: { backgroundColor: colors.surfaceSubtle },
  selected: { backgroundColor: colors.primary },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 68,
    paddingLeft: spacing.lg,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
  },
  disc: {
    alignItems: "center",
    backgroundColor: rosa[100],
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  // On the chosen row's rosa profundo the disc turns white (board `elegida`).
  discSelected: { backgroundColor: colors.card },
});
