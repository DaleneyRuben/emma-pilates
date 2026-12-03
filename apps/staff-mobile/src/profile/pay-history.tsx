import { formatMoney } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import { Chevron, colors, Glyph, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { type StatementStatus, paidCentavos, statementStatus, statusLine } from "./pay-ledger";
import { payPeriodHeading } from "./pay-period-heading";

// Each status keeps one icon, here and on the statement screen; its words say
// the status in the one ink (follow-up 285: never a colour of its own).
export const statusTone = {
  paid: { glyph: "check", tone: "ink" },
  unpaid: { glyph: "clock", tone: "ink" },
  open: { glyph: "hourglass", tone: "ink" },
  closed: { glyph: "clock", tone: "ink" },
} as const satisfies Record<StatementStatus["kind"], { glyph: string; tone: "ink" | "onDark" }>;

// Finding 111, proposal B: one compact row per statement, newest first; a
// row opens the statement's own screen.
export function PayHistory({
  onOpen,
  payments,
  selectedId = null,
  statements,
}: {
  /** Rule 32: the statement open beside the list (M06T) is filled rosa profundo. */
  selectedId?: string | null;
  onOpen: (statementId: string) => void;
  payments: OwnSalaryPaymentDto[];
  statements: PayStatementDto[];
}) {
  return (
    <RowCard label="Historial">
      {statements.map((statement) => {
        const { heading, label } = payPeriodHeading(statement);
        const status = statementStatus(statement, payments);
        const tone = statusTone[status.kind];
        const amount = formatMoney(paidCentavos(statement, status));
        const selected = statement.id === selectedId;
        const ink = selected ? "onDark" : "ink";
        return (
          <Pressable
            accessibilityLabel={`${label}, ${statusLine(status)}, ${amount}`}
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
            <View style={styles.body}>
              <Text tone={ink} variant="titulo-fila">
                {heading}
              </Text>
              <View style={styles.status}>
                <Glyph
                  color={selected ? colors.onPrimary : colors.text}
                  name={tone.glyph}
                  size={15}
                  strokeWidth={1.6}
                />
                <Text tone={selected ? "onDark" : tone.tone} variant="secundario">
                  {statusLine(status)}
                </Text>
              </View>
            </View>
            <Text tone={ink} variant="cifra">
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
  status: { alignItems: "center", flexDirection: "row", gap: spacing.xs },
});
