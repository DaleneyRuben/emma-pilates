import type { ClientPauseDto } from "@pilates/api-contracts";
import { PrimaryButton, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { awaitsReceipt, pauseInReviewLine, reasonSentence } from "./pause-copy";

/**
 * Follow-up 331 (C3): Mi plan's white card while an observed payment holds
 * the Plan, with Staff's reason verbatim and the way to regularize; once the
 * new receipt is sent it says it is in review (C5's words).
 */
export function PauseCard({
  onRegularize,
  pause,
}: {
  onRegularize: () => void;
  pause: ClientPauseDto;
}) {
  const awaiting = awaitsReceipt(pause);
  return (
    <View style={styles.card} testID="subscription-pause">
      <Text variant="titulo-fila">
        {awaiting ? "No pudimos confirmar tu pago" : "Tu pago está en revisión"}
      </Text>
      <Text variant="compacto">
        {awaiting
          ? `${reasonSentence(pause.reason)} Mientras tanto no puedes reservar; tus clases reservadas siguen en pie.`
          : pauseInReviewLine}
      </Text>
      {awaiting ? (
        <View style={styles.button}>
          <PrimaryButton
            label="Regularizar mi pago"
            onPress={onRegularize}
            testID="subscription-regularize"
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  button: { marginTop: spacing.sm },
  card: { ...surfaces.card, gap: spacing.xs, padding: spacing.mdLg },
});
