import { StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * An informative line (redesign, rule 18, kit `note`): the alert glyph and the
 * words in `compacto` on a white strip, never the shape or shadow of a button.
 */
export function NoticeRow({
  danger = false,
  message,
  testID,
}: {
  /** A refusal: the glyph and the words in Destructivo, announced as an alert. */
  danger?: boolean;
  message: string;
  testID?: string;
}) {
  return (
    <View style={styles.row} testID={testID}>
      <Glyph
        color={danger ? colors.destructivo : colors.error}
        name="alert"
        size={18}
        strokeWidth={1.7}
      />
      <Text
        accessibilityRole={danger ? "alert" : undefined}
        style={styles.message}
        tone={danger ? "destructivo" : undefined}
        variant="compacto"
      >
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  message: { flex: 1 },
  row: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
});
