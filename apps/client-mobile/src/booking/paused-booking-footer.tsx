import type { ClientPauseDto } from "@pilates/api-contracts";
import { PrimaryButton } from "@pilates/mobile-core";

import { awaitsReceipt } from "../subscription/pause-copy";

/**
 * Follow-up 331 (C6; round 2, C04p): the class detail while an observed
 * payment holds the Plan. The notice above already says it is on hold, so the
 * footer is the way to regularize, or, once the new receipt is sent, the off
 * button whose label says it is in review (principles §3.5).
 */
export function PausedBookingFooter({
  onRegularize,
  pause,
}: {
  onRegularize: () => void;
  pause: Pick<ClientPauseDto, "regularization">;
}) {
  if (!awaitsReceipt(pause)) {
    return <PrimaryButton disabled disabledReason="Pago en revisión" label="Reservar esta clase" />;
  }
  return (
    <PrimaryButton label="Regularizar mi pago" onPress={onRegularize} testID="session-regularize" />
  );
}
