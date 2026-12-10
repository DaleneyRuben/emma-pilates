import { InlineError, PrimaryButton, TextButton } from "@pilates/mobile-core";
import { StyleSheet } from "react-native";

import type { PaymentStanding } from "../payments/payment-standing";

/** Why Reservar is off on the class detail (follow-up 246, C04c–C04f). */
export type BookingOffReason = "no_plan" | "no_classes" | "in_review" | "rejected";

/** A payment in review or rejected wins over the two Plan cases. */
export function bookingOffReason(standing: PaymentStanding, hasPlan: boolean): BookingOffReason {
  if (standing.kind !== "none") return standing.kind;
  return hasPlan ? "no_classes" : "no_plan";
}

/** Round 2 (C04d–C04f): the reason is the off button's own label; the link is the way out. */
const copy: Record<Exclude<BookingOffReason, "no_plan">, { label: string; action: string }> = {
  no_classes: { label: "Sin clases en tu plan", action: "Comprar un plan" },
  in_review: { label: "Pago en revisión", action: "Ver estado del pago" },
  rejected: { label: "Pago no confirmado", action: "Subir otro comprobante" },
};

export function BookingOffFooter({
  busy,
  error,
  onAction,
  reason,
}: {
  busy: boolean;
  error: string | null;
  onAction: () => void;
  reason: BookingOffReason;
}) {
  // C04c: without a Plan the footer is only the solid way to buy one.
  if (reason === "no_plan") return <PrimaryButton label="Ver planes" onPress={onAction} />;
  return (
    <>
      <PrimaryButton disabled disabledReason={copy[reason].label} label="Reservar esta clase" />
      <TextButton
        label={busy ? "Preparando…" : copy[reason].action}
        onPress={() => {
          if (!busy) onAction();
        }}
      />
      {/* C04f3: a centred group, a 16 pt alert and a 13 pt sentence. */}
      {error === null ? null : (
        <InlineError centered field style={styles.error}>
          {error}
        </InlineError>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  error: { textAlign: "center" },
});
