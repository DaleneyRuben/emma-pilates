import {
  type InvoiceChoice,
  invoiceDataPayload,
  invoiceIncompleteNote,
  NoticeRow,
  PrimaryButton,
  spacing,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import type { PaymentMethod } from "./payment-method-options";

/**
 * Redesign E-P02 (rule 27): the refusal (red, E-P02c) and the button end the
 * form, with no loose line. E-P02b, E-P03a/b, E-P05: a disabled button's label
 * is its reason, first of all how she pays (15A); while the photo uploads (E-P05c/d) it only waits, with its
 * own words.
 */
export function PaymentActions({
  amount,
  branchMissing,
  closePurchase,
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
  /** «Cerrar su compra», while the one in her app stops the sale. */
  closePurchase: ReactNode;
  failure: string | null;
  invoice: InvoiceChoice;
  lockedTo: PaymentMethod | null;
  /** `null` until one is chosen. */
  method: PaymentMethod | null;
  onConfirm: () => void;
  receipt: "missing" | "ready" | "uploading";
  submitting: boolean;
}) {
  const waitsForPhoto = method === "qr" && receipt !== "ready";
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
      {closePurchase}
      <PrimaryButton
        // The first QR on its way: the button waits for her answer, not for itself.
        busy={submitting && method !== null}
        disabled={
          method === null ||
          closePurchase !== null ||
          branchMissing ||
          waitsForPhoto ||
          invoiceDataPayload(invoice) === "incomplete" ||
          (lockedTo !== null && lockedTo !== method)
        }
        disabledReason={method === null ? undefined : reason}
        label={
          method === null
            ? "Elige cómo paga"
            : method === "cash"
              ? `Confirmar ${amount} en efectivo`
              : `Confirmar ${amount} por QR`
        }
        onPress={onConfirm}
        testID={
          method === null
            ? "payment-method-missing"
            : method === "cash"
              ? "cash-confirm"
              : "front-desk-send"
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm, marginTop: spacing.xs },
});
