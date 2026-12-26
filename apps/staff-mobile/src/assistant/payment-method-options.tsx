import {
  colors,
  Glyph,
  maxTextScale,
  type GlyphName,
  radii,
  spacing,
  StatePill,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { CardLabel } from "../ui/card-pieces";

export type PaymentMethod = "cash" | "qr";

const options: { icon: GlyphName; key: PaymentMethod; label: string }[] = [
  { icon: "money", key: "cash", label: "Efectivo" },
  { icon: "qr", key: "qr", label: "QR" },
];

const closedReason = "Pago en revisión";

const iconSize = 24;
const checkSize = 18;
/** «Efectivo» at the usual letter. */
const longestLabel = 62;

/** Whether «Efectivo», its icon and its check fit in half the line. */
function useFitsTwoWays() {
  const { fontScale, width } = useWindowDimensions();
  const half = (width - 2 * spacing.lg - spacing.smLg) / 2;
  const needed =
    2 * (spacing.lg + 1.5) +
    iconSize +
    spacing.md +
    longestLabel * Math.min(fontScale, maxTextScale) +
    spacing.xs +
    checkSize;
  return half >= needed;
}

/**
 * «Cómo paga» as two large options with their icons under its label (E-P02;
 * 15A, owner, 2026-12-24), as wide as the screen's content, with no lines around
 * them (344u). White with a 400 outline, neither chosen on entry; the chosen one
 * 600 with white text and a check. A narrow screen, or large letters, set one
 * under the other. The way closed by a pending payment is off (FIX-028) and
 * says why with a tag (OQ-16).
 */
export function PaymentMethodOptions({
  lockedTo,
  onSelect,
  selected,
}: {
  lockedTo: PaymentMethod | null;
  onSelect: (method: PaymentMethod) => void;
  /** `null` until reception says how she pays. */
  selected: PaymentMethod | null;
}) {
  const fits = useFitsTwoWays();
  return (
    <View style={styles.card}>
      <CardLabel>Cómo paga</CardLabel>
      <View
        accessibilityLabel="Cómo paga"
        accessibilityRole="radiogroup"
        style={[styles.row, !fits && styles.stacked]}
        testID="payment-methods"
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
                fits && styles.half,
                filled && styles.chosen,
                disabled && styles.closed,
              ]}
              testID={`payment-method-${option.key}`}
            >
              {/* E-P02, E-P05: the chosen way carries a check at its end. */}
              <View style={styles.label}>
                <Glyph
                  color={filled ? colors.white : colors.text}
                  name={option.icon}
                  size={iconSize}
                  strokeWidth={1.7}
                />
                <Text style={styles.words} tone={filled ? "onDark" : "ink"} variant="titulo-fila">
                  {option.label}
                </Text>
                {filled ? (
                  <Glyph color={colors.white} name="check" size={checkSize} strokeWidth={2} />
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
  half: { flex: 1 },
  label: {
    alignItems: "center",
    flexDirection: "row",
  },
  option: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.button,
    borderWidth: 1.5,
    gap: spacing.xxs,
    justifyContent: "center",
    minHeight: 76,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  row: { flexDirection: "row", gap: spacing.smLg },
  stacked: { flexDirection: "column" },
  words: { flex: 1, marginLeft: spacing.md, marginRight: spacing.xs },
});
