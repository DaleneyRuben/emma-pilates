import { StyleSheet, View, type StyleProp } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text, type TextLayoutStyle } from "./text";
import { colors, spacing } from "./tokens";

/**
 * An error (redesign, rules 25 and 27, kit `inlineError`): the alert icon and
 * the sentence in Destructivo, announced as an alert. A request's error is
 * `cuerpo`; a field's own error is `secundario`, under the field: pass
 * `field`. `icon` swaps the alert for another glyph where a board draws one.
 */
export function InlineError({
  children,
  field = false,
  centered = false,
  icon = "alert",
  row = false,
  style,
  testID,
}: {
  /** The icon and the sentence centred, under a centred block (a footer, a photo). */
  centered?: boolean;
  children: string;
  field?: boolean;
  icon?: GlyphName;
  /** In a list's own row (C12g2–C12g4): an 18 pt icon, 8 from a 14 pt sentence. */
  row?: boolean;
  style?: StyleProp<TextLayoutStyle>;
  testID?: string;
}) {
  const sentence = (
    <Text
      accessibilityRole="alert"
      style={[styles.sentence, style]}
      testID={testID}
      tone="destructivo"
      variant={field ? "secundario" : row ? "compacto" : "cuerpo"}
    >
      {children}
    </Text>
  );
  return (
    <View style={[styles.row, centered && styles.centered, row && styles.inRow]}>
      <Glyph
        color={colors.destructivo}
        name={icon}
        size={row ? 18 : 16}
        strokeWidth={1.7}
        testID={`inline-error-icon-${icon}`}
      />
      {sentence}
    </View>
  );
}

const styles = StyleSheet.create({
  inRow: { gap: spacing.sm },
  centered: { justifyContent: "center" },
  row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.smd },
  sentence: { flexShrink: 1 },
});
