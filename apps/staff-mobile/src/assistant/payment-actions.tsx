import {
  type InvoiceChoice,
  invoiceDataPayload,
  invoiceIncompleteNote,
  NoticeRow,
  PrimaryButton,
  spacing,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import type { PaymentMethod } from "./payment-method-options";

/**
 * Redesign E-P02 (rule 27): the refusal (red, E-P02c) and the button end the
 * form, with no loose line. E-P02b, E-P03a/b, E-P05: a disabled button's label
 * is its reason; while the photo uploads (E-P05c/d) it only waits, with its
 * own words.
 */
export function PaymentActions({
  amount,
  branchMissing,
  failure,
  invoice,
  lockedTo,
  method,
  onConfirm,
  receipt,
  submitting,
}: {
  amount: string;
  branchMissing: boolean;
  failure: string | null;
  invoice: InvoiceChoice;
  lockedTo: PaymentMethod | null;
  method: PaymentMethod;
  onConfirm: () => void;
  receipt: "missing" | "ready" | "uploading";
  submitting: boolean;
}) {
  const cash = method === "cash";
  const waitsForPhoto = !cash && receipt !== "ready";
  const reason = branchMissing
    ? "Elige la sucursal"
    : waitsForPhoto
      ? receipt === "missing"
        ? "Falta el comprobante"
        : undefined
      : (invoiceIncompleteNote(invoice) ?? undefined);
  return (
    <View style={styles.end} testID="payment-actions">
      {failure !== null ? <NoticeRow bordered danger message={failure} /> : null}
      <PrimaryButton
        busy={submitting}
        disabled={
          branchMissing ||
          waitsForPhoto ||
          invoiceDataPayload(invoice) === "incomplete" ||
          (lockedTo !== null && lockedTo !== method)
        }
        disabledReason={reason}
        label={cash ? `Confirmar ${amount} en efectivo` : `Confirmar ${amount} por QR`}
        onPress={onConfirm}
        testID={cash ? "cash-confirm" : "front-desk-send"}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm, marginTop: spacing.xs },
});
