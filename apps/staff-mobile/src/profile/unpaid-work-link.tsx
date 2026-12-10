import { Chevron, colors, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet } from "react-native";

/**
 * E-M01, E-M01f, E-M12 and tablet (owner, round 4): the `aviso` link, rosa
 * profundo on the screen's ground with its chevron; it opens her agenda.
 */
export function UnpaidWorkLink({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityLabel={text}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.link, pressed && styles.pressed]}
      testID="pay-unpaid-work"
    >
      <Text numberOfLines={1} style={styles.text} variant="compacto-600">
        {text}
      </Text>
      <Chevron size={16} strokeWidth={1.7} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: { alignItems: "center", flexDirection: "row", gap: spacing.sm, minHeight: 44 },
  pressed: { backgroundColor: colors.surfaceSubtle },
  text: { flex: 1, minWidth: 0 },
});
