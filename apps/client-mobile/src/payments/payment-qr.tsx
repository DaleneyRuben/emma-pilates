import {
  brand,
  colors,
  FullScreenImage,
  Glyph,
  OutlinedButton,
  PrimaryButton,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { formatBolivianos } from "../plans/plan-format";
import type { PaymentLayout } from "./payment-layout";
import { QrBone } from "./payment-loading";
import { PaymentNote } from "./payment-note";
import { QrSavedNotice } from "./qr-save-outcome";
import { useSaveQr } from "./save-qr";
import { useSavedQr } from "./saved-qr";
import { useQrImage } from "./use-qr-image";

const saveFailure =
  "No pudimos guardar el QR. Permite que Emma Pilates Studio agregue fotos en Ajustes.";

/** The studio's QR for one payment: its image, and that this phone has it. */
export function usePaymentQr(fetcher: typeof globalThis.fetch, id: string) {
  const image = useQrImage(fetcher);
  const { known, remember, saved } = useSavedQr(id);
  const saving = useSaveQr(image.qr?.uri ?? null, remember);
  return { ...image, ...saving, known, saved };
}

type PaymentQr = ReturnType<typeof usePaymentQr>;

/** What stands on the QR's corner reaches this far past its card. */
const reach = { bottom: 16, side: 28 };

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
  const side = layout.qr;
  const size =
    ratio >= 1 ? { height: side / ratio, width: side } : { height: side, width: side * ratio };
  return (
    <View testID="payment-qr">
      <Text accessibilityRole="header" variant="titulo-seccion">
        1 · Paga con el QR del estudio
      </Text>
      {qr.failedAt === "card" ? (
        <PaymentNote danger message={saveFailure} style={styles.note} />
      ) : qr.saved ? (
        <PaymentNote
          icon="check"
          message="QR guardado en tus fotos"
          style={styles.note}
          testID="qr-saved"
        />
      ) : null}
      {uri === null && qr.failed ? (
        <View style={[styles.failure, { minHeight: side + 28 }]} testID="qr-failure">
          <Text accessibilityRole="alert" style={styles.centred} variant="cuerpo">
            No pudimos cargar el QR del estudio.
          </Text>
          <OutlinedButton label="Reintentar" onPress={qr.retry} size="compact" />
        </View>
      ) : (
        <View style={styles.place}>
          {uri === null ? (
            <View style={[styles.card, styles.loading]}>
              <QrBone size={side} testID="qr-placeholder" />
            </View>
          ) : (
            <>
              <Pressable
                accessibilityLabel="Código QR del estudio. Toca para ampliarlo."
                accessibilityRole="button"
                onPress={() => setEnlarged(true)}
                style={styles.card}
              >
                <Image
                  accessibilityLabel="Código QR del estudio"
                  resizeMode="contain"
                  source={{ uri }}
                  style={size}
                />
              </Pressable>
              <Pressable
                accessibilityLabel="Ampliar"
                accessibilityRole="button"
                onPress={() => setEnlarged(true)}
                style={styles.enlarge}
              >
                <Glyph color={brand.rosaProfundo} name="expand" size={19} strokeWidth={1.7} />
              </Pressable>
            </>
          )}
        </View>
      )}
      <FullScreenImage
        aspectRatio={ratio}
        centred
        // Over its button, where a narrow phone shows it without scrolling.
        footer={
          <View style={styles.footer}>
            {qr.savedAt === "view" ? (
              <QrSavedNotice />
            ) : qr.failedAt === "view" ? (
              <PaymentNote danger message={saveFailure} />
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
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 14 },
  centred: { textAlign: "center" },
  enlarge: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: brand.rosaEmpolvado,
    borderRadius: 22,
    borderWidth: 1,
    bottom: 0,
    height: 44,
    justifyContent: "center",
    position: "absolute",
    right: 0,
    width: 44,
  },
  failure: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.card,
    borderRadius: 24,
    gap: spacing.smd,
    justifyContent: "center",
    marginBottom: reach.bottom,
    marginTop: 13,
    maxWidth: 300,
    padding: spacing.md,
    width: "100%",
  },
  footer: { gap: spacing.mdLg },
  lead: { alignItems: "center", gap: 2 },
  loading: { opacity: 0.75 },
  note: { marginTop: 4 },
  // Android gives a control no touch outside its parent, so the parent holds it whole.
  place: {
    alignSelf: "center",
    marginTop: 13,
    paddingBottom: reach.bottom,
    paddingHorizontal: reach.side,
  },
});
