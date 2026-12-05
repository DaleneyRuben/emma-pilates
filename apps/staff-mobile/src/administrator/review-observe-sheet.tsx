import { ConfirmationSheet, FormField, Text } from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { firstName } from "../notifications/review-notices";

/** Booking ADR-0015: the reason she reads is 1 to 300 characters. */
export const observeReasonMaxLength = 300;

/**
 * Follow-up 331 S2: the reason the Client reads as written, and what
 * observing does to her Plan and her Bookings.
 */
export function ReviewObserveSheet({
  busy,
  clientName,
  onDismiss,
  onObserve,
  visible,
}: {
  busy: boolean;
  clientName: string;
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
      confirmLabel="Observar pago"
      confirmTestID="observe-confirm"
      dismissLabel="Cancelar"
      onConfirm={() => onObserve(trimmed)}
      onDismiss={onDismiss}
      testID="observe-sheet"
      title="Observar pago"
      tone="primary"
      visible={visible}
    >
      {/* Board S2: what observing does comes before the field. */}
      <Text variant="cuerpo">
        {`${name} verá el motivo y su plan quedará en pausa hasta que envíe un comprobante nuevo. Sus clases reservadas siguen en pie.`}
      </Text>
      <FormField
        hint="La clienta lo verá tal cual. Máximo 300 caracteres."
        label="Motivo"
        maxLength={observeReasonMaxLength}
        multiline
        onChangeText={setReason}
        placeholder="Ej.: El banco no muestra la transferencia."
        style={styles.reason}
        testID="observe-reason"
        value={reason}
      />
    </ConfirmationSheet>
  );
}

const styles = StyleSheet.create({
  reason: { minHeight: 92, textAlignVertical: "top" },
});
