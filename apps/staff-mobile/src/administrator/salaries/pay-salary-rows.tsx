import { Chevron, colors, Glyph, type GlyphName, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * E-D32's «Fecha del pago · Hoy, vie 27 nov · Cambiar»: what she chose under
 * its quiet label, and «Cambiar» at the end. The whole row opens its sheet.
 * With nothing chosen yet the label leads and the link says «Elegir» (E-C18);
 * with no `onPress` the value is fixed and `detail` says why (E-C22e).
 */
export function ChangeRow({
  detail,
  label,
  onPress,
  testID,
  value,
}: {
  detail?: string;
  label: string;
  onPress?: () => void;
  testID?: string;
  value?: string;
}) {
  const link = onPress === undefined ? undefined : value === undefined ? "Elegir" : "Cambiar";
  const spoken = [label, value, detail, link].filter(Boolean).join(", ");
  const content = (
    <>
      <View style={styles.body}>
        <Text variant={value === undefined ? "titulo-fila" : "secundario"}>{label}</Text>
        {value === undefined ? null : <Text variant="titulo-fila">{value}</Text>}
        {detail === undefined ? null : <Text variant="secundario">{detail}</Text>}
      </View>
      {link === undefined ? null : <Text variant="enlace">{link}</Text>}
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessibilityLabel={spoken} accessible style={styles.change} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={spoken}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.change, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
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
      <Chevron flush size={16} tone="quiet" />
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
      <Text style={styles.label} tone={tone} variant="titulo-fila">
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
        <Text style={styles.valueText} tone={tone} variant="compacto">
          {value}
        </Text>
      </View>
      {onPress === undefined || selected ? null : <Chevron flush size={16} tone="quiet" />}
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
  // STA-031: «Clases» never breaks inside the word; its value goes on below.
  label: { flexShrink: 0, maxWidth: "60%" },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
  },
  // Filled, the row keeps its words 16 pt inside.
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  value: {
    alignItems: "center",
    flex: 1,
    flexDirection: "row",
    gap: spacing.smd,
    justifyContent: "flex-end",
  },
  valueText: { flexShrink: 1, textAlign: "right" },
});
