import { Chevron, colors, Glyph, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * FIX-083 (Ronda 2 pick A): «Todo al día» in one small card instead of half a
 * screen, with what is clear under it. The Administrator's home and Sueldos.
 */
export function AllClearCard({
  message,
  onPress,
  testID,
}: {
  message: string;
  /** Follow-up 329: the home's card still opens Pagos, for «Revisados». */
  onPress?: () => void;
  testID?: string;
}) {
  const content = (
    <>
      <Glyph color={colors.successText} name="check" size={22} strokeWidth={1.7} />
      <View style={styles.text}>
        <Text variant="titulo-fila">Todo al día</Text>
        <Text variant="secundario">{message}</Text>
      </View>
      {onPress === undefined ? null : <Chevron size={16} strokeWidth={1.5} tone="muted" />}
    </>
  );
  if (onPress === undefined) {
    return (
      <View
        accessibilityLabel={`Todo al día. ${message}`}
        accessible
        style={styles.card}
        testID={testID}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={`Todo al día. ${message}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.card, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  pressed: { opacity: 0.7 },
  text: { flex: 1, gap: spacing.xxs },
});
