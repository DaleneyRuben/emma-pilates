import { formatMoney } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import { Chevron, colors, Glyph, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import { type HistoryEntry, historyEntries } from "./pay-history-entries";
import type { StatementStatus } from "./pay-ledger";

// Each status keeps one icon, here and on the statement screen; its words say
// the status in the one ink (follow-up 285: never a colour of its own).
export const statusTone = {
  paid: { glyph: "check", tone: "ink" },
  unpaid: { glyph: "clock", tone: "ink" },
  // Board E-M01 (audit E26): what is not paid yet is the clock.
  open: { glyph: "clock", tone: "ink" },
  closed: { glyph: "clock", tone: "ink" },
  blocked: { glyph: "clock", tone: "ink" },
} as const satisfies Record<StatementStatus["kind"], { glyph: string; tone: "ink" | "onDark" }>;

// Finding 111, proposal B: one compact row per statement, newest first; a
// row opens the statement's own screen.
export function PayHistory({
  onOpen,
  onOpenWeek,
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
  /** EP-semana-fila: an earlier week opens its paid Evaluations. */
  onOpenWeek: (week: string) => void;
  payments: OwnSalaryPaymentDto[];
  statements: PayStatementDto[];
}) {
  return (
    <PayRows
      entries={historyEntries(statements, payments, undefined, summaryId)}
      label="Historial"
      onOpen={({ statementId, week }) => {
        if (week !== undefined) onOpenWeek(week);
        else if (statementId !== null) onOpen(statementId);
      }}
      selectedId={selectedId}
    />
  );
}

/** The rows of «Historial», and those of a week or a month of paid Evaluations. */
export function PayRows({
  entries,
  label: heading,
  onOpen,
  selectedId = null,
}: {
  entries: HistoryEntry[];
  label?: string;
  onOpen: (entry: HistoryEntry) => void;
  selectedId?: string | null;
}) {
  return (
    <RowCard label={heading} inset={40 + spacing.smLg}>
      {entries.map((entry) => {
        const { label, line, statementId, title: short } = entry;
        const tone = statusTone[entry.status];
        const amount = formatMoney(entry.centavos);
        const selected = statementId !== null && statementId === selectedId;
        const ink = selected ? "onDark" : "ink";
        return (
          <Pressable
            accessibilityLabel={`${label}, ${line}, ${amount}`}
            accessibilityRole="button"
            accessibilityState={selected ? { selected } : undefined}
            key={entry.key}
            onPress={() => onOpen(entry)}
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
              <View style={styles.top}>
                <Text style={styles.title} tone={ink} variant="titulo-fila">
                  {short}
                </Text>
                <Text tone={ink} variant="valor">
                  {amount}
                </Text>
              </View>
              <Text tone={selected ? "onDark" : tone.tone} variant="secundario">
                {line}
              </Text>
            </View>
            {selected ? null : <Chevron flush size={16} strokeWidth={1.5} tone="muted" />}
          </Pressable>
        );
      })}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 1 },
  pressed: { backgroundColor: colors.surfaceSubtle },
  // Filled, the row keeps its words 16 pt inside.
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.md,
  },
  title: { flex: 1 },
  // Board E-M01: the amount stands on the period's line, the state under both.
  top: { alignItems: "baseline", flexDirection: "row", gap: spacing.sm },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  // On the chosen row's rosa profundo the disc turns white (board `elegida`).
  discSelected: { backgroundColor: colors.card },
});
