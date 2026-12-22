import type { ClientPauseDto } from "@pilates/api-contracts";
import { PrimaryButton, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { awaitsReceipt, pauseInReviewLine, reasonSentence } from "./pause-copy";

/**
 * Follow-up 331 (C3): Mi plan's block while an observed payment holds
 * the Plan, with Staff's reason verbatim and the way to regularize; once the
 * new receipt is sent it says it is in review (C5's words). With the button it
 * has no lines and is as wide as the plan card; without it, it sits between
 * flush lines (344s).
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
    <View style={awaiting ? styles.withButton : styles.lines} testID="subscription-pause">
      {/* Round 2 C12s (S9): the refusal heading is red. */}
      <Text tone={awaiting ? "destructivo" : undefined} variant="titulo-fila">
        {awaiting ? "No pudimos confirmar tu pago" : "Tu pago está en revisión"}
      </Text>
      <Text variant="compacto">
        {awaiting
          ? `${reasonSentence(pause.reason)} Mientras tanto no puedes reservar; tus clases reservadas siguen en pie.`
          : pauseInReviewLine}
      </Text>
      {awaiting ? (
        <PrimaryButton
          label="Regularizar mi pago"
          onPress={onRegularize}
          testID="subscription-regularize"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  lines: { ...surfaces.card, gap: spacing.xs, paddingVertical: spacing.mdLg },
  withButton: { gap: spacing.smLg, paddingTop: spacing.smd },
});
