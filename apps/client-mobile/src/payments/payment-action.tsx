import { PrimaryButton } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { paymentStep } from "./payment-layout";
import { PaymentNote } from "./payment-note";
import type { usePaymentQr } from "./payment-qr";
import { qrSaveFailure } from "./qr-save-outcome";

/**
 * The payment's one solid button (follow-up 361): it saves the QR, then
 * chooses the receipt, then sends it. A photo already chosen goes first,
 * whether she saved the QR or not. What went wrong stands right over it.
 */
export function PaymentAction({
  error,
  hasPhoto,
  holdSend = false,
  onChoose,
  onSend,
  qr,
  sending,
  uploading,
}: {
  error: string | null;
  hasPhoto: boolean;
  /** Something it sends is still being read. */
  holdSend?: boolean;
  onChoose: () => void;
  onSend: () => void;
  qr: ReturnType<typeof usePaymentQr>;
  sending: boolean;
  uploading: boolean;
}) {
  const step = paymentStep({ hasPhoto, saved: qr.saved, uploading });
  const shown = error ?? (step === "save" && qr.failedAt === "card" ? qrSaveFailure : null);
  return (
    <View style={styles.action} testID="payment-footer">
      {shown === null ? null : <PaymentNote danger message={shown} style={styles.error} />}
      {step === "save" ? (
        <PrimaryButton
          busy={qr.saving}
          disabled={qr.qr === null || !qr.known}
          icon="save"
          label="Guardar QR"
          largeIcon
          onPress={() => void qr.save("card")}
          size="large"
          testID="payment-save-qr"
        />
      ) : step === "choose" ? (
        <PrimaryButton
          icon="upload"
          label="Elegir comprobante"
          largeIcon
          onPress={onChoose}
          size="large"
          testID="payment-choose"
        />
      ) : (
        <PrimaryButton
          busy={sending}
          disabled={!hasPhoto || uploading || holdSend}
          label="Enviar comprobante"
          onPress={onSend}
          size="large"
          testID="payment-submit"
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { marginTop: 8 },
  error: { marginBottom: 14, marginTop: -4 },
});
