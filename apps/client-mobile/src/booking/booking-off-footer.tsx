import { InlineError, PrimaryButton } from "@pilates/mobile-core";

import type { PaymentStanding } from "../payments/payment-standing";
import { BlockedFooter } from "./blocked-footer";
import { planEndsLine } from "./session-detail-copy";

/** Why Reservar is off on the class detail (follow-up 246, C04c–C04f). */
export type BookingOffReason = "no_plan" | "no_classes" | "in_review" | "rejected";

/** A payment in review or rejected wins over the two Plan cases. */
export function bookingOffReason(standing: PaymentStanding, hasPlan: boolean): BookingOffReason {
  if (standing.kind !== "none") return standing.kind;
  return hasPlan ? "no_classes" : "no_plan";
}

/** C04e's sentence, also said by a Plan on hold whose new receipt is in review. */
export const paymentInReviewReason =
  "Tu pago está en revisión. Podrás reservar cuando lo confirmemos.";

/** Follow-up 337h (Option A, C04d–C04f): the reason once, then the way out. */
const copy: Record<Exclude<BookingOffReason, "no_plan">, { reason: string; action: string }> = {
  no_classes: { reason: "No te quedan clases en tu plan.", action: "Comprar un plan" },
  in_review: { reason: paymentInReviewReason, action: "Ver mi pago" },
  rejected: { reason: "No pudimos confirmar tu pago.", action: "Subir otro comprobante" },
};

export function BookingOffFooter({
  busy,
  error,
  guestPassUsed = false,
  onAction,
  planEndsOn = null,
  reason,
}: {
  busy: boolean;
  error: string | null;
  /** C04k6: her only «plan» is a Guest Pass she already used. */
  guestPassUsed?: boolean;
  onAction: () => void;
  /** V02-05: her Plan has classes and ends before this one. */
  planEndsOn?: string | null;
  reason: BookingOffReason;
}) {
  // C04c: without a Plan the footer is only the solid way to buy one.
  if (reason === "no_plan") return <PrimaryButton label="Ver planes" onPress={onAction} />;
  return (
    <>
      <BlockedFooter
        // C04f2: the label stays while the new payment is prepared, with the spinner.
        action={{ busy, label: copy[reason].action, onPress: onAction }}
        reason={
          reason === "no_classes" && planEndsOn !== null
            ? planEndsLine(planEndsOn)
            : reason === "no_classes" && guestPassUsed
              ? "Ya usaste tu clase de invitada."
              : copy[reason].reason
        }
      />
      {/* C04f3: a centred group, a 16 pt alert and a 13 pt sentence. */}
      {error === null ? null : (
        <InlineError centered field>
          {error}
        </InlineError>
      )}
    </>
  );
}
