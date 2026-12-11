import { StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * A request's failure above the form's button (C24e, C25e, C25g, E-F11d): a
 * white box with a 1.5 pt Destructivo rule, one 18 pt alert and the sentence
 * in `cuerpo`, both in Destructivo (design principles §7b), announced as an
 * alert.
 */
export function FailureBox({ message, testID }: { message: string; testID?: string }) {
  return (
    <View style={styles.box} testID={testID}>
      <Glyph
        color={colors.destructivo}
        name="alert"
        size={18}
        strokeWidth={1.7}
        style={styles.glyph}
      />
      <Text accessibilityRole="alert" style={styles.message} tone="destructivo" variant="cuerpo">
        {message}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    alignItems: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.destructivo,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  glyph: { marginTop: spacing.xxs },
  message: { flex: 1 },
});
