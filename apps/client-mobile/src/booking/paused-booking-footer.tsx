import type { ClientPauseDto } from "@pilates/api-contracts";
import { PrimaryButton } from "@pilates/mobile-core";

import { awaitsReceipt } from "../subscription/pause-copy";
import { BlockedFooter } from "./blocked-footer";
import { paymentInReviewReason } from "./booking-off-footer";

/**
 * Follow-up 331 (C6; round 2, C04p): the class detail while an observed
 * payment holds the Plan. The notice above already says it is on hold, so the
 * footer is the way to regularize, or, once the new receipt is sent, C04e's
 * neutral line that it is in review (follow-up 337h, Option A).
 */
export function PausedBookingFooter({
  onRegularize,
  pause,
}: {
  onRegularize: () => void;
  pause: Pick<ClientPauseDto, "regularization">;
}) {
  if (!awaitsReceipt(pause)) {
    return <BlockedFooter reason={paymentInReviewReason} />;
  }
  return (
    <PrimaryButton label="Regularizar mi pago" onPress={onRegularize} testID="session-regularize" />
  );
}
