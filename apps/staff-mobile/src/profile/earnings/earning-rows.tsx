import { formatMoney, type OwnEarlierMonthDto } from "@pilates/api-contracts";
import { Chevron, colors, Glyph, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../../ui/card-pieces";
import { earlierMonthLine, type EarningLine, monthTitle } from "./earnings-text";

/**
 * E-M10p, E-M10c, E-M10n: how the month is made up, one row per period,
 * concept or side, with its dot, its line and its amount, as the statement's
 * concept rows (E-M06e). A row opens its statement when it has one.
 */
export function EarningRows({
  label,
  lines,
  onOpen,
  onOpenPaid,
}: {
  label: string;
  lines: EarningLine[];
  onOpen: (statementId: string) => void;
  onOpenPaid?: () => void;
}) {
  return (
    <RowCard label={label} inset={8 + spacing.md}>
      {lines.map((line) => {
        const name = [line.label, line.detail, line.amount]
          .filter((part) => part !== null)
          .join(", ");
        const content = (
          <>
            <View style={[styles.dot, line.dot !== undefined && { backgroundColor: line.dot }]} />
            <View style={styles.body}>
              <Text variant="titulo-fila">{line.label}</Text>
              {line.detail === null ? null : <Text variant="secundario">{line.detail}</Text>}
            </View>
            <Text variant="valor">{line.amount}</Text>
          </>
        );
        const { statementId } = line;
        const open =
          statementId !== null
            ? () => onOpen(statementId)
            : line.opensPaid
              ? onOpenPaid
              : undefined;
        if (open === undefined) {
          return (
            <View
              accessibilityLabel={name}
              accessible
              key={line.key}
              style={styles.row}
              testID="earning-row"
            >
              {content}
            </View>
          );
        }
        return (
          <Pressable
            accessibilityLabel={name}
            accessibilityRole="button"
            key={line.key}
            onPress={open}
            style={({ pressed }) => [styles.row, pressed && styles.pressed]}
            testID="earning-row"
          >
            {content}
            <Chevron flush size={16} strokeWidth={1.5} tone="muted" />
          </Pressable>
        );
      })}
    </RowCard>
  );
}

/** «Meses anteriores»: each month with its total and whether it is paid; each opens (its month, or the Coordinator's liquidación). */
export function EarlierMonths({
  months,
  onOpen,
}: {
  months: OwnEarlierMonthDto[];
  onOpen: (month: OwnEarlierMonthDto) => void;
}) {
  return (
    <RowCard label="Meses anteriores" inset={40 + spacing.smLg}>
      {months.map((month) => {
        const title = monthTitle(month.month);
        const amount = formatMoney(month.totalCentavos);
        const { paid, line } = earlierMonthLine(month);
        return (
          <Pressable
            accessibilityLabel={`${title}, ${amount}, ${line}`}
            accessibilityRole="button"
            key={month.month}
            onPress={() => onOpen(month)}
            style={({ pressed }) => [styles.monthRow, pressed && styles.pressed]}
            testID="earlier-month-row"
          >
            <View style={styles.disc}>
              <Glyph
                color={colors.text}
                name={paid ? "check" : "clock"}
                size={20}
                strokeWidth={1.7}
              />
            </View>
            <View style={styles.monthBody}>
              <View style={styles.monthTop}>
                <Text style={styles.monthTitle} variant="titulo-fila">
                  {title}
                </Text>
                <Text variant="valor">{amount}</Text>
              </View>
              <Text variant="secundario">{line}</Text>
            </View>
            <Chevron flush size={16} strokeWidth={1.5} tone="muted" />
          </Pressable>
        );
      })}
    </RowCard>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 2 },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  dot: { backgroundColor: colors.primary, borderRadius: 4, height: 8, width: 8 },
  monthBody: { flex: 1, gap: 1 },
  monthRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
    minHeight: 48,
    paddingVertical: 10,
  },
  monthTitle: { flex: 1 },
  monthTop: { alignItems: "baseline", flexDirection: "row", gap: spacing.sm },
  pressed: { backgroundColor: colors.surfaceSubtle },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
});
