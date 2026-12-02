import { StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * An informative line (redesign, rule 18, kit `note`): the alert glyph and the
 * words in `compacto` on a white strip, never the shape or shadow of a button.
 */
export function NoticeRow({ message, testID }: { message: string; testID?: string }) {
  return (
    <View style={styles.row} testID={testID}>
      <Glyph color={colors.error} name="alert" size={18} strokeWidth={1.7} />
      <Text style={styles.message} variant="compacto">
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
