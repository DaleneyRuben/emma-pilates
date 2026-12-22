import { Chevron, colors, Glyph, type GlyphName, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * E-D32's «Fecha del pago · Hoy, vie 27 nov · Cambiar»: what she chose under
 * its quiet label, and «Cambiar» at the end. The whole row opens its sheet.
 */
export function ChangeRow({
  label,
  onPress,
  testID,
  value,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  value: string;
}) {
  return (
    <Pressable
      accessibilityLabel={`${label}, ${value}, Cambiar`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.change, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.body}>
        <Text variant="secundario">{label}</Text>
        <Text variant="titulo-fila">{value}</Text>
      </View>
      <Text variant="enlace">Cambiar</Text>
    </Pressable>
  );
}

/** E-D32's «Cambiar monto»: one 64 pt row with its chevron that opens the amount sheet. */
export function LinkRow({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.change, pressed && styles.pressed]}
    >
      <Text style={styles.body} variant="titulo-fila">
        {label}
      </Text>
      <Chevron flush size={16} strokeWidth={1.5} tone="quiet" />
    </Pressable>
  );
}

/**
 * E-D32's «QR de cobro · Ver»: a label, a quiet value at the end with an
 * optional icon («✓ Adjunto»), and the chevron when it opens something.
 * `selected` is the row whose detail stands beside it on a tablet (D35T,
 * rule 32): filled rosa profundo with white words, no chevron.
 */
export function ValueLinkRow({
  icon,
  label,
  onPress,
  selected = false,
  testID,
  value,
}: {
  icon?: GlyphName;
  label: string;
  onPress?: () => void;
  selected?: boolean;
  testID?: string;
  value: string;
}) {
  const tone = selected ? "onDark" : "ink";
  const content = (
    <>
      <Text style={styles.body} tone={tone} variant="titulo-fila">
        {label}
      </Text>
      <View style={styles.value}>
        {icon === undefined ? null : (
          <Glyph
            color={selected ? colors.white : colors.text}
            name={icon}
            size={16}
            strokeWidth={1.7}
          />
        )}
        <Text tone={tone} variant="compacto">
          {value}
        </Text>
      </View>
      {onPress === undefined || selected ? null : (
        <Chevron flush size={16} strokeWidth={1.5} tone="quiet" />
      )}
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessibilityLabel={`${label}, ${value}`} accessible style={styles.row} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={`${label}, ${value}`}
      accessibilityRole="button"
      accessibilityState={selected ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [styles.row, selected && styles.selected, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  change: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
  },
  // Filled, the row keeps its words 16 pt inside.
  selected: { backgroundColor: colors.primary, paddingHorizontal: spacing.lg },
  value: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
});
