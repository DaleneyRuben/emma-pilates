import { spacing, Text } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/**
 * A label and its value on one Lino row (v2 S10, S14, S25 summaries): the key
 * in `cuerpo`, the value in `titulo-fila`. `strong` is the total: its key in
 * `titulo-fila`, its amount in `cifra`. `compact` is the boards' value table
 * (audit SC-18, E-D04, E-D15): keys in `compacto`, values in `compacto-600`,
 * 44 pt rows 14 pt from the sides; a strong total keeps `titulo-fila`.
 */
export function ValueRow({
  compact = false,
  label,
  long = false,
  strong = false,
  value,
}: {
  compact?: boolean;
  label: string;
  /** What a person wrote, which may take several lines: the key keeps its own (17B). */
  long?: boolean;
  strong?: boolean;
  value: ReactNode;
}) {
  const small = compact && !strong;
  return (
    <View style={[styles.row, compact && styles.compact, long && styles.long]} testID="value-row">
      <Text
        style={long ? styles.wholeLabel : styles.label}
        variant={strong ? "titulo-fila" : small ? "compacto" : "cuerpo"}
      >
        {label}
      </Text>
      {typeof value === "string" ? (
        // Board E-D04 `tabla` (audit E20): a strong row's figure is `titulo-fila`.
        <Text
          style={[styles.value, long && styles.longValue]}
          variant={small ? "compacto-600" : "titulo-fila"}
        >
          {value}
        </Text>
      ) : (
        value
      )}
    </View>
  );
}

ValueRow.rowLine = "fact" as const;

const styles = StyleSheet.create({
  compact: { minHeight: 44 },
  // STA-031: the key never breaks inside a word; the value goes on below.
  label: { flexShrink: 0, maxWidth: "60%" },
  long: { alignItems: "baseline", gap: spacing.xlSm, paddingVertical: spacing.md },
  longValue: { flex: 1 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 52,
    paddingVertical: spacing.sm,
  },
  value: { flexShrink: 1, textAlign: "right" },
  wholeLabel: { flexShrink: 0 },
});
