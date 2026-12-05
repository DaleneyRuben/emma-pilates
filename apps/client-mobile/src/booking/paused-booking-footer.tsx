import type { ClientPauseDto } from "@pilates/api-contracts";
import { PrimaryButton, Text } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import { awaitsReceipt, pausedBookingLine, pauseInReviewLine } from "../subscription/pause-copy";

/**
 * Follow-up 331 (C6): the class detail while an observed payment holds the
 * Plan, as a frozen day's footer does: no booking, the way to regularize and
 * why; once the new receipt is sent, only that it is in review.
 */
export function PausedBookingFooter({
  onRegularize,
  pause,
}: {
  onRegularize: () => void;
  pause: Pick<ClientPauseDto, "regularization">;
}) {
  if (!awaitsReceipt(pause)) {
    return (
      <Text style={styles.line} variant="secundario">
        {pauseInReviewLine}
      </Text>
    );
  }
  return (
    <>
      <PrimaryButton
        label="Regularizar mi pago"
        onPress={onRegularize}
        testID="session-regularize"
      />
      <Text style={styles.line} variant="secundario">
        {pausedBookingLine}
      </Text>
    </>
  );
}

const styles = StyleSheet.create({
  line: { textAlign: "center" },
});
