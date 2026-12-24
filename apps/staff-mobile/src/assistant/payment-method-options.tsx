import { colors, Glyph, radii, spacing, StatePill, surfaces, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { CardLabel } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";

export type PaymentMethod = "cash" | "qr";

const options: { key: PaymentMethod; label: string }[] = [
  { key: "cash", label: "Efectivo" },
  { key: "qr", label: "QR" },
];

const closedReason = "Pago en revisión";

/**
 * Staff pick E3 C: «Cómo paga» as two large options under its label (E-P02),
 * as wide as the screen's content, with no lines around them (344u). White with a 400 outline; the
 * chosen one 600 with white text. The way closed by a pending payment is off
 * (FIX-028) and says why with a tag (OQ-16).
 */
export function PaymentMethodOptions({
  lockedTo,
  onSelect,
  selected,
}: {
  lockedTo: PaymentMethod | null;
  onSelect: (method: PaymentMethod) => void;
  selected: PaymentMethod;
}) {
  const tablet = useIsTablet();
  return (
    <View style={styles.card}>
      <CardLabel>Cómo paga</CardLabel>
      <View
        accessibilityLabel="Cómo paga"
        accessibilityRole="radiogroup"
        style={[styles.row, tablet && styles.rowTablet]}
      >
        {options.map((option) => {
          const disabled = lockedTo !== null && lockedTo !== option.key;
          // A closed way is never drawn as chosen, and says why it is off.
          const filled = option.key === selected && !disabled;
          return (
            <Pressable
              accessibilityLabel={disabled ? `${option.label}. ${closedReason}` : option.label}
              accessibilityRole="radio"
              accessibilityState={{ checked: option.key === selected, disabled }}
              disabled={disabled}
              key={option.key}
              onPress={() => onSelect(option.key)}
              style={[
                styles.option,
                tablet && styles.optionTablet,
                filled && styles.chosen,
                disabled && styles.closed,
              ]}
              testID={`payment-method-${option.key}`}
            >
              {/* E-P02, E-P05: the chosen way's label carries a check at its end. */}
              <View style={styles.label}>
                <Text tone={filled ? "onDark" : "ink"} variant="titulo-fila">
                  {option.label}
                </Text>
                {filled ? (
                  <Glyph color={colors.white} name="check" size={16} strokeWidth={1.7} />
                ) : null}
              </View>
              {disabled ? <StatePill tone="soft">{closedReason}</StatePill> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.controls, gap: spacing.smLg },
  chosen: { backgroundColor: colors.primary, borderColor: colors.primary },
  // E-P02a: a way closed by a pending payment, rosa 50 behind a dashed 400 line.
  closed: { backgroundColor: colors.background, borderStyle: "dashed" },
  label: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  option: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.button,
    borderWidth: 1.5,
    flex: 1,
    gap: spacing.xxs,
    justifyContent: "center",
    minHeight: 64,
    paddingLeft: spacing.smLg,
    paddingRight: spacing.sm,
    paddingVertical: spacing.sm,
  },
  optionTablet: { paddingLeft: spacing.mdLg },
  row: { flexDirection: "row", gap: spacing.smd },
  rowTablet: { gap: spacing.sm },
});
