import { StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * An informative line (redesign, rule 18, kit `note`): the alert glyph and the
 * words in `compacto` on a white strip, never the shape or shadow of a button.
 */
export function NoticeRow({
  bordered = false,
  danger = false,
  icon = "alert",
  message,
  testID,
}: {
  /** Kit `aviso` (E-D05): a rosa 200 rule round the strip, the words centred on the glyph. */
  bordered?: boolean;
  /** A refusal: the glyph and the words in Destructivo, announced as an alert. */
  danger?: boolean;
  /** The kit's leading glyph: `alert` unless the board draws another (info, calendar, clock…). */
  icon?: GlyphName;
  message: string;
  testID?: string;
}) {
  return (
    <View style={[styles.row, bordered && styles.bordered]} testID={testID}>
      <Glyph
        color={danger ? colors.destructivo : colors.error}
        name={icon}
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
  bordered: {
    alignItems: "center",
    borderColor: colors.borderSoft,
    borderWidth: 1,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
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
