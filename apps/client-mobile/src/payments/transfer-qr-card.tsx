import { FullScreenImage, Glyph, PrimaryButton, spacing, Text, colors } from "@pilates/mobile-core";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { usePaymentLayout } from "./payment-page";
import { QrPlace } from "./qr-place";
import { QrSaveFailure, QrSavedNotice } from "./qr-save-outcome";
import { useSaveQr } from "./save-qr";
import { useQrImage } from "./use-qr-image";

/**
 * An evaluation's studio QR, as a plan's (rule R16, option A): large and
 * centred on its white card with its round «Ampliar», and «Guardar QR» under
 * it. Enlarged on a light full-screen view, which saves it too (MOB-063).
 */
export function TransferQrCard({ fetcher }: { fetcher: typeof globalThis.fetch }) {
  const { failed, qr, retry } = useQrImage(fetcher);
  const uri = qr?.uri ?? null;
  const ratio = qr?.ratio ?? 1;
  const layout = usePaymentLayout();
  const [enlarged, setEnlarged] = useState(false);
  const { failedAt, save, savedAt, saving } = useSaveQr(uri);

  return (
    <View style={styles.block} testID="transfer-qr-card">
      <QrPlace
        failed={failed}
        onEnlarge={() => setEnlarged(true)}
        onRetry={retry}
        ratio={ratio}
        side={layout.qr}
        uri={uri}
      />
      {failedAt === "card" ? <QrSaveFailure /> : null}
      {uri === null ? null : (
        <Pressable
          accessibilityLabel="Guardar QR"
          accessibilityRole="button"
          onPress={() => void save("card")}
          style={styles.save}
        >
          <Glyph
            color={colors.primaryDeep}
            name="save"
            size={16}
            strokeWidth={1.7}
            testID="qr-action-icon"
          />
          <Text variant="enlace">Guardar QR</Text>
        </Pressable>
      )}
      {savedAt === "card" ? <QrSavedNotice /> : null}
      <FullScreenImage
        aspectRatio={ratio}
        banner={savedAt === "view" ? <QrSavedNotice /> : undefined}
        footer={
          <View style={styles.footer}>
            {failedAt === "view" ? <QrSaveFailure /> : null}
            <PrimaryButton busy={saving} label="Guardar QR" onPress={() => void save("view")} />
          </View>
        }
        framed
        label="Código QR ampliado"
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
  block: { gap: spacing.xs },
  footer: { gap: spacing.md },
  save: {
    alignItems: "center",
    alignSelf: "center",
    flexDirection: "row",
    gap: spacing.smd,
    minHeight: 44,
  },
});
