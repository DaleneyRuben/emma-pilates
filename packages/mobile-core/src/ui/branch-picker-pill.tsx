import { Pressable, StyleSheet } from "react-native";

import { Chevron } from "./chevron";
import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * «Sucursal Centro ⌄», the one button that chooses a Branch in both apps
 * (R14): a 44 pt white capsule as wide as its words, with a pin and a chevron down.
 */
export function BranchPickerPill({
  name,
  onPress,
  open,
  testID,
}: {
  name: string;
  onPress: () => void;
  open: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={`Sucursal: ${name}`}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      onPress={onPress}
      style={styles.pill}
      testID={testID}
    >
      <Glyph color={colors.text} name="pin" size={16} strokeWidth={1.7} />
      <Text style={styles.words} variant="compacto">
        Sucursal <Text variant="compacto-600">{name}</Text>
      </Text>
      <Chevron
        direction={open ? "up" : "down"}
        flush
        size={16}
        testID="branch-picker-chevron"
        tone="primary"
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
  },
  words: { flexShrink: 1 },
});
