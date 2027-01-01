import { FullScreenImage, PrimaryButton, spacing, Text } from "@pilates/mobile-core";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { formatBolivianos } from "../plans/plan-format";
import type { PaymentLayout } from "./payment-layout";
import { PaymentNote } from "./payment-note";
import { QrPlace } from "./qr-place";
import { QrSavedNotice, qrSaveFailure } from "./qr-save-outcome";
import { useSaveQr } from "./save-qr";
import { useSavedQr } from "./saved-qr";
import { useQrImage } from "./use-qr-image";

/** The studio's QR for one payment: its image, and that this phone has it. */
export function usePaymentQr(fetcher: typeof globalThis.fetch, id: string) {
  const image = useQrImage(fetcher);
  const { known, remember, saved } = useSavedQr(id);
  const saving = useSaveQr(image.qr?.uri ?? null, remember);
  return { ...image, ...saving, known, saved };
}

type PaymentQr = ReturnType<typeof usePaymentQr>;

/**
 * «1 · Paga con el QR del estudio» (follow-up 361): the QR whole on its white
 * card, tapped to see it big; the solid button under the layers saves it.
 */
export function PaymentQrLayer({
  amountCentavos,
  layout,
  qr,
}: {
  amountCentavos: number;
  layout: PaymentLayout;
  qr: PaymentQr;
}) {
  const [enlarged, setEnlarged] = useState(false);
  const uri = qr.qr?.uri ?? null;
  const ratio = qr.qr?.ratio ?? 1;
  return (
    <View testID="payment-qr">
      <Text accessibilityRole="header" variant="titulo-seccion">
        1 · Paga con el QR del estudio
      </Text>
      {qr.failedAt === "card" ? (
        <PaymentNote danger message={qrSaveFailure} style={styles.note} />
      ) : qr.saved ? (
        <PaymentNote
          icon="check"
          message="QR guardado en tus fotos"
          style={styles.note}
          testID="qr-saved"
        />
      ) : null}
      <QrPlace
        failed={qr.failed}
        onEnlarge={() => setEnlarged(true)}
        onRetry={qr.retry}
        ratio={ratio}
        side={layout.qr}
        uri={uri}
      />
      <FullScreenImage
        aspectRatio={ratio}
        centred
        // Over its button, where a narrow phone shows it without scrolling.
        footer={
          <View style={styles.footer}>
            {qr.savedAt === "view" ? (
              <QrSavedNotice />
            ) : qr.failedAt === "view" ? (
              <PaymentNote danger message={qrSaveFailure} />
            ) : null}
            <PrimaryButton
              busy={qr.saving}
              icon="save"
              label="Guardar QR"
              largeIcon
              onPress={() => void qr.save("view")}
              size="large"
            />
          </View>
        }
        framed
        label="Código QR ampliado"
        lead={
          <View style={styles.lead}>
            <Text variant="titulo-fila">Monto exacto</Text>
            <Text maxFontSizeMultiplier={1.15} variant="cifra-grande">
              {formatBolivianos(amountCentavos)}
            </Text>
          </View>
        }
        onClose={() => setEnlarged(false)}
        title="QR del estudio"
        tone="light"
        uri={uri}
        visible={enlarged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  footer: { gap: spacing.mdLg },
  lead: { alignItems: "center", gap: 2 },
  note: { marginTop: 4 },
});
