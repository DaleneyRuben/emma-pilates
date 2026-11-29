import { Chevron, colors, Glyph, type GlyphName, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * E-D32's «Monto · Bs 450,00 · Cambiar»: what she chose under its quiet
 * label, and «Cambiar» at the end. The whole row opens its sheet.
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

/**
 * E-D32's «QR de cobro · Ver»: a label, a quiet value at the end with an
 * optional icon («✓ Adjunto»), and the chevron when it opens something.
 */
export function ValueLinkRow({
  icon,
  label,
  onPress,
  testID,
  value,
}: {
  icon?: GlyphName;
  label: string;
  onPress?: () => void;
  testID?: string;
  value: string;
}) {
  const content = (
    <>
      <Text style={styles.body} variant="titulo-fila">
        {label}
      </Text>
      <View style={styles.value}>
        {icon === undefined ? null : (
          <Glyph color={colors.text} name={icon} size={16} strokeWidth={1.7} />
        )}
        <Text variant="compacto">{value}</Text>
      </View>
      {onPress === undefined ? null : <Chevron size={16} strokeWidth={1.5} tone="quiet" />}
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
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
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
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
  },
  value: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
});
