import type { ClientPauseDto } from "@pilates/api-contracts";
import { PrimaryButton, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { awaitsReceipt, pauseInReviewLine, reasonSentence } from "./pause-copy";

/**
 * Follow-up 331 (C3): in the button's place on Mi plan while an observed
 * payment holds the Plan, with Staff's reason verbatim and the way to
 * regularize; once the new receipt is sent it says it is in review (C5's
 * words). Its words stand in the middle, as the ring over them (follow-up 361).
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
    <View style={styles.block} testID="subscription-pause">
      {/* Round 2 C12s (S9): the refusal heading is red. */}
      <Text
        style={styles.centred}
        tone={awaiting ? "destructivo" : undefined}
        variant="titulo-fila"
      >
        {awaiting ? "No pudimos confirmar tu pago" : "Tu pago está en revisión"}
      </Text>
      <Text style={styles.centred} variant="compacto">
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
  block: { gap: spacing.xs },
  button: { marginTop: 6 },
  centred: { textAlign: "center" },
});
