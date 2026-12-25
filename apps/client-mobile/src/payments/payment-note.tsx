import { colors, Glyph, type GlyphName, Text } from "@pilates/mobile-core";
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
  return (
    <View accessibilityLiveRegion="polite" style={[styles.row, style]} testID={testID}>
      <View style={styles.glyph}>
        <Glyph
          color={danger ? colors.destructivo : colors.text}
          name={icon}
          size={18}
          strokeWidth={icon === "check" ? 2 : 1.7}
        />
      </View>
      <Text
        accessibilityRole={danger ? "alert" : undefined}
        style={styles.message}
        tone={danger ? "destructivo" : undefined}
        variant="paso-15"
      >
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
