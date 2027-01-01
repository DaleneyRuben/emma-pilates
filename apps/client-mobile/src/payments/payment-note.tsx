import { colors, Glyph, type GlyphName, NoticeRow, Text } from "@pilates/mobile-core";
import { type StyleProp, StyleSheet, View, type ViewStyle } from "react-native";

/** A glyph and a line straight on a layer of the payment, with no strip (follow-up 361). */
export function PaymentNote({
  danger = false,
  icon = "alert",
  message,
  style,
  testID,
}: {
  danger?: boolean;
  icon?: GlyphName;
  message: string;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  // Rule R07: a failure looks the same everywhere.
  if (danger) return <NoticeRow danger message={message} style={style} testID={testID} />;
  return (
    <View accessibilityLiveRegion="polite" style={[styles.row, style]} testID={testID}>
      <View style={styles.glyph}>
        <Glyph color={colors.text} name={icon} size={18} strokeWidth={icon === "check" ? 2 : 1.7} />
      </View>
      <Text style={styles.message} variant="cuerpo">
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  glyph: { marginTop: 1 },
  message: { flexShrink: 1 },
  row: { flexDirection: "row", gap: 8 },
});
