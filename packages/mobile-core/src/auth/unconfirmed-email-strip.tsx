import { StyleSheet, View } from "react-native";

import { Text } from "../ui/text";
import { TextButton } from "../ui/text-button";
import { colors, radii, spacing } from "../ui/tokens";

/** Under the password while the strip shows, for who registered twice. */
export const usualPasswordHint = "¿Ya tenías cuenta? Usa tu contraseña de siempre.";

/**
 * C01e2 (V03-30, option C): Login refused the address this phone registered
 * and has not confirmed. She may be new, or have had an account all along and
 * no email coming, so it never says that one went out.
 */
export function UnconfirmedEmailStrip({ onResend }: { onResend: () => void }) {
  return (
    <View style={styles.strip} testID="login-unconfirmed-email">
      <Text
        accessibilityLiveRegion="polite"
        accessibilityRole="alert"
        style={styles.words}
        variant="compacto"
      >
        ¿Cuenta nueva? Confirma tu correo.
      </Text>
      <TextButton label="Reenviar" onPress={onResend} />
    </View>
  );
}

const styles = StyleSheet.create({
  // C01e2: the 50 fill with no rule, 12 before the words and 10 after the
  // link, 8 of them the link's own padding.
  strip: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: radii.cell,
    flexDirection: "row",
    paddingLeft: spacing.md,
    paddingRight: spacing.xxs,
  },
  words: { flex: 1, paddingVertical: spacing.sm },
});
