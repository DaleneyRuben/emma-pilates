import {
  colors,
  FullScreenImage,
  Glyph,
  LineIcon,
  OutlinedButton,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import { Path, Polyline } from "react-native-svg";

import { QrBone } from "./payment-loading";
import { QrSaveFailure, QrSavedNotice } from "./qr-save-outcome";
import { useSaveQr } from "./save-qr";
import { useQrImage } from "./use-qr-image";

// Redesign C10: the QR on the left of its card, what to do with it on the right.
const qrBox = 108;

/** «Ampliar» and «Guardar QR»: quiet text actions with a line icon (follow-up 95). */
function QrAction({
  children,
  label,
  onPress,
}: {
  children: ReactNode;
  label: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={styles.action}
    >
      <LineIcon color={colors.primaryDeep} size={16} strokeWidth={1.7} testID="qr-action-icon">
        {children}
      </LineIcon>
      <Text variant="enlace">{label}</Text>
    </Pressable>
  );
}

/**
 * An evaluation's studio QR, as Client 10's was (follow-up 95): drawn whole at its own proportions
 * (a non-square bank QR loses its edges when cropped), and enlarged on a
 * light full-screen view from the QR itself or «Ampliar». «Guardar QR», under
 * the QR and in the view, adds it to the photo library (MOB-063). Round 2
 * (C10, C10a): no «Escanéalo…» line and no note under the enlarged QR.
 */
export function TransferQrCard({ fetcher }: { fetcher: typeof globalThis.fetch }) {
  const { failed, qr, retry } = useQrImage(fetcher);
  const uri = qr?.uri ?? null;
  const ratio = qr?.ratio ?? 1;
  const [enlarged, setEnlarged] = useState(false);
  const { failedAt, save, savedAt, saving } = useSaveQr(uri);
  const size =
    ratio >= 1 ? { height: qrBox / ratio, width: qrBox } : { height: qrBox, width: qrBox * ratio };

  const broken = uri === null && failed;

  return (
    <View style={broken ? styles.brokenCard : styles.card} testID="transfer-qr-card">
      {broken ? (
        <>
          {/* Board C10q2 (audit row 17): a compact row with the red line, then
              round 2's outline «Reintentar» (the screen's solid is «Enviar»). */}
          <View accessibilityRole="alert" style={styles.failure} testID="qr-failure">
            <View style={styles.failureDisc}>
              <Glyph color={colors.destructivo} name="alert" size={24} strokeWidth={1.7} />
            </View>
            <Text style={styles.side} tone="destructivo" variant="cuerpo">
              No pudimos cargar el QR del estudio.
            </Text>
          </View>
          <OutlinedButton label="Reintentar" onPress={retry} size="compact" />
        </>
      ) : (
        <>
          <View style={styles.row}>
            {uri === null ? (
              <QrBone testID="qr-placeholder" />
            ) : (
              <Pressable
                accessibilityLabel="Código QR del estudio. Toca para ampliarlo."
                accessibilityRole="button"
                onPress={() => setEnlarged(true)}
              >
                <Image
                  accessibilityLabel="Código QR del estudio"
                  resizeMode="contain"
                  source={{ uri }}
                  style={size}
                />
              </Pressable>
            )}
            <View style={styles.side}>
              {uri === null ? null : (
                <View style={styles.actions}>
                  <QrAction label="Ampliar" onPress={() => setEnlarged(true)}>
                    <Polyline points="4,9 4,4 9,4" />
                    <Polyline points="15,4 20,4 20,9" />
                    <Polyline points="20,15 20,20 15,20" />
                    <Polyline points="9,20 4,20 4,15" />
                  </QrAction>
                  <QrAction label="Guardar QR" onPress={() => void save("card")}>
                    <Path d="M12 4v11" />
                    <Polyline points="7.5,10.5 12,15 16.5,10.5" />
                    <Path d="M4.5 15v3.5A1.5 1.5 0 0 0 6 20h12a1.5 1.5 0 0 0 1.5-1.5V15" />
                  </QrAction>
                </View>
              )}
            </View>
          </View>
          {savedAt === "card" ? <QrSavedNotice /> : null}
          {failedAt === "card" ? <QrSaveFailure /> : null}
        </>
      )}
      <FullScreenImage
        aspectRatio={ratio}
        banner={savedAt === "view" ? <QrSavedNotice onView /> : undefined}
        footer={
          <View style={styles.footer}>
            <PrimaryButton busy={saving} label="Guardar QR" onPress={() => void save("view")} />
            {failedAt === "view" ? <QrSaveFailure /> : null}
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
  action: { alignItems: "center", flexDirection: "row", gap: spacing.smd, minHeight: 44 },
  actions: { columnGap: spacing.mdLg, flexDirection: "row", flexWrap: "wrap" },
  // 344u (C10q2): with the full-width «Reintentar» the block has no lines.
  brokenCard: { ...surfaces.controls, gap: spacing.smLg },
  card: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.mdLg },
  failure: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  failureDisc: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.borderSoft,
    borderRadius: 24,
    borderWidth: 1,
    height: 48,
    justifyContent: "center",
    width: 48,
  },
  footer: { gap: spacing.md },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.mdLg },
  side: { flex: 1, gap: spacing.xs },
});
