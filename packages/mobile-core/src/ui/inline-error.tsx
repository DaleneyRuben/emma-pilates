import { StyleSheet, useWindowDimensions, View, type StyleProp } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text, type TextLayoutStyle } from "./text";
import { colors, spacing } from "./tokens";
import { maxTextScale, textVariants } from "./type-scale";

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
  const { fontScale } = useWindowDimensions();
  const variant = field ? "secundario" : row ? "compacto" : "cuerpo";
  const line = textVariants[variant].lineHeight * Math.min(fontScale, maxTextScale);
  const sentence = (
    <Text
      accessibilityRole="alert"
      style={[styles.sentence, style]}
      testID={testID}
      tone="destructivo"
      variant={variant}
    >
      {children}
    </Text>
  );
  return (
    <View style={[styles.row, centered && styles.centered, row && styles.inRow]}>
      {/* Centred on the first line, whatever the phone's text size. */}
      <View style={[styles.icon, { height: line }]} testID="inline-error-icon-box">
        <Glyph
          color={colors.destructivo}
          name={icon}
          size={row ? 18 : 16}
          strokeWidth={1.7}
          testID={`inline-error-icon-${icon}`}
        />
      </View>
      {sentence}
    </View>
  );
}

const styles = StyleSheet.create({
  icon: { justifyContent: "center" },
  inRow: { gap: spacing.sm },
  centered: { justifyContent: "center" },
  row: { alignItems: "flex-start", flexDirection: "row", gap: spacing.smd },
  sentence: { flexShrink: 1 },
});
