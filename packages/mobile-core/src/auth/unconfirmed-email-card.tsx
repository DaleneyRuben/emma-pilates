import { StyleSheet, View } from "react-native";

import { OutlinedButton } from "../ui/outlined-button";
import { Text } from "../ui/text";
import { colors, radii, spacing } from "../ui/tokens";

/**
 * C01e2 (walkthrough n.º 4): Login refused the address this phone registered
 * and has not confirmed, so it says so instead of «El correo o la contraseña
 * no son correctos», with a way to send the link again.
 */
export function UnconfirmedEmailCard({ email, onResend }: { email: string; onResend: () => void }) {
  return (
    <View accessibilityRole="alert" style={styles.card} testID="login-unconfirmed-email">
      <Text variant="titulo-fila">Todavía no confirmaste tu correo</Text>
      <Text variant="cuerpo">
        {`Te enviamos un enlace a ${email}. Ábrelo para activar tu cuenta y después inicia sesión.`}
      </Text>
      <OutlinedButton label="Reenviar correo" onPress={onResend} size="compact" />
    </View>
  );
}

/**
 * C01c3 (walkthrough n.º 2): Resend reported the verification email bounced,
 * so «Revisa tu correo» asks her to check the address instead of waiting. It
 * fills the result card under the envelope disc (kit `resultado`).
 */
export function BouncedEmailCard({ email }: { email: string }) {
  return (
    <View accessibilityRole="alert" style={styles.bounced} testID="check-email-bounced">
      <Text variant="titulo-bloque">El correo rebotó</Text>
      <Text variant="cuerpo">{`No pudimos entregar el correo a ${email}. Revisa la dirección.`}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // C01e2: the aviso on 50, a 200 rule, radius 14, padding 14, gap 8.
  card: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.band,
    borderRadius: radii.cell,
    borderWidth: 1,
    gap: spacing.sm,
    padding: spacing.mdLg,
  },
  // C01c3: the title and the sentence keep the result card's 10 pt gap.
  bounced: { gap: spacing.smLg },
});
