import { ConfirmationSheet, FormField, Text } from "@pilates/mobile-core";
import { type ReactNode, useState } from "react";
import { StyleSheet } from "react-native";

import { firstName } from "../notifications/review-notices";

/** Booking ADR-0015: the reason she reads is 1 to 300 characters. */
export const observeReasonMaxLength = 300;

/**
 * Follow-up 331 S2, E-D06d «El dinero no llegó»: one line on what it does to
 * her Plan, and the reason the Client reads as written.
 */
export function ReviewObserveSheet({
  busy,
  clientName,
  failureRow,
  onDismiss,
  onObserve,
  visible,
}: {
  busy: boolean;
  clientName: string;
  /** Why it was not recorded, inside the sheet: the screen under it is covered. */
  failureRow: ReactNode;
  onDismiss: () => void;
  onObserve: (reason: string) => void;
  visible: boolean;
}) {
  const [reason, setReason] = useState("");
  const trimmed = reason.replace(/\s+/g, " ").trim();
  const name = firstName(clientName) || "La clienta";
  return (
    <ConfirmationSheet
      busy={busy}
      confirmDisabledReason={trimmed === "" ? "Escribe el motivo." : undefined}
      confirmLabel="El dinero no llegó"
      confirmTestID="observe-confirm"
      onConfirm={() => onObserve(trimmed)}
      onDismiss={onDismiss}
      testID="observe-sheet"
      title="El dinero no llegó"
      tone="primary"
      visible={visible}
    >
      <Text variant="cuerpo">{`${name} no podrá reservar hasta regularizar su pago.`}</Text>
      <FormField
        hint="Máximo 300 caracteres."
        label="Motivo"
        maxLength={observeReasonMaxLength}
        multiline
        onChangeText={setReason}
        style={styles.reason}
        testID="observe-reason"
        value={reason}
      />
      {failureRow}
    </ConfirmationSheet>
  );
}

const styles = StyleSheet.create({
  reason: { minHeight: 92, textAlignVertical: "top" },
});
