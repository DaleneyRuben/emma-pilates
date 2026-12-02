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
  style,
  testID,
}: {
  /** The icon and the sentence centred, under a centred block (a footer, a photo). */
  centered?: boolean;
  children: string;
  field?: boolean;
  icon?: GlyphName;
  style?: StyleProp<TextLayoutStyle>;
  testID?: string;
}) {
  const sentence = (
    <Text
      accessibilityRole="alert"
      style={[styles.sentence, style]}
      testID={testID}
      tone="destructivo"
      variant={field ? "secundario" : "cuerpo"}
    >
      {children}
    </Text>
  );
  return (
    <View style={[styles.row, centered && styles.centered]}>
      <Glyph
        color={colors.destructivo}
        name={icon}
        size={16}
        strokeWidth={1.7}
        testID={`inline-error-icon-${icon}`}
      />
      {sentence}
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { justifyContent: "center" },
  row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.smd },
  sentence: { flexShrink: 1 },
});
