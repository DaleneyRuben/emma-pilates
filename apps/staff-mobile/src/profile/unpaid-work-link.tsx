import { Chevron, colors, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import type { UnpaidLine } from "./pay-unpaid-work";

/**
 * E-M01, E-M01f, E-M12 and tablet (owner, round 4): the `aviso` link, rosa
 * profundo on the screen's ground with its chevron; it opens her agenda.
 * Retest OBS22: «sin asistencia» then «en revisión», each its own link, alike.
 */
export function UnpaidWorkLinks({ lines, onPress }: { lines: UnpaidLine[]; onPress: () => void }) {
  if (lines.length === 0) return null;
  return (
    <View>
      {lines.map((line) => (
        <Pressable
          accessibilityLabel={line.text}
          accessibilityRole="button"
          key={line.kind}
          onPress={onPress}
          style={({ pressed }) => [styles.link, pressed && styles.pressed]}
          testID={line.kind === "review" ? "pay-unpaid-review" : "pay-unpaid-work"}
        >
          {/* With the largest letter it wraps to a second line, never «no se pag…». */}
          <Text style={styles.text} variant="compacto-600">
            {line.text}
          </Text>
          <Chevron flush size={16} strokeWidth={1.7} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  link: { alignItems: "center", flexDirection: "row", gap: spacing.sm, minHeight: 44 },
  pressed: { backgroundColor: colors.surfaceSubtle },
  text: { flex: 1, minWidth: 0 },
});
