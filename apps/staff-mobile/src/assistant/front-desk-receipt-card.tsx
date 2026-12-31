import { getGetTransferQrImageUrl } from "@pilates/api-contracts";
import {
  colors,
  Glyph,
  loadPrivateImageWithRatio,
  radii,
  ReceiptUploadingRow,
  spacing,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { useIsTablet } from "../ui/use-is-tablet";

export type FrontDeskReceipt = { imageAssetId: string };

/**
 * S10 QR (E-P05): the studio QR to show the Client, one line beside it. An
 * image that does not load is told to the form, never left as an empty box.
 */
export function StudioQrCard({ onFailed }: { onFailed: () => void }) {
  const fetcher = useStaffFetcher();
  const qr = useQuery({
    queryKey: ["studio-transfer-qr"],
    queryFn: async () => {
      const image = await loadPrivateImageWithRatio(fetcher, getGetTransferQrImageUrl());
      if (image === null) throw new Error("The studio QR could not be loaded");
      return image;
    },
    retry: false,
  });
  const failed = qr.isLoadingError;
  useEffect(() => {
    if (failed) onFailed();
  }, [failed, onFailed]);
  return (
    <View style={styles.card} testID="studio-qr-card">
      <View
        accessibilityLabel="QR del estudio para transferir"
        accessibilityRole="image"
        style={styles.qrBox}
      >
        {qr.data ? (
          <Image
            source={{ uri: qr.data.uri }}
            style={[styles.qr, { aspectRatio: qr.data.aspectRatio }]}
          />
        ) : null}
      </View>
      <Text style={styles.qrLine} variant="secundario">
        QR del estudio · muéstraselo a la clienta
      </Text>
    </View>
  );
}

export type ReceiptSource = "camera" | "library";

/**
 * S10 QR: the receipt waits here until «Enviar comprobante» (walkthrough 21,
 * FIX-028); choosing it sends nothing. It comes from the camera or from the
 * gallery, for one the Client sent by WhatsApp (design follow-up 254 § 2).
 */
/** The photo on its way up, or the moment between the picker's return and it. */
export type ReceiptUploadState = { localUri: string; progress: number } | { preparing: true };

export function FrontDeskReceiptCard({
  onChoose,
  receipt,
  uploading = null,
}: {
  onChoose: (source: ReceiptSource) => void;
  receipt: FrontDeskReceipt | null;
  /** C10u, as in the Client app: the photo on its way up, nothing to tap. */
  uploading?: ReceiptUploadState | null;
}) {
  const tablet = useIsTablet();
  const [changing, setChanging] = useState(false);
  const choose = (source: ReceiptSource) => {
    setChanging(false);
    onChoose(source);
  };
  if (uploading !== null) {
    return (
      <View style={styles.underQr}>
        {"preparing" in uploading ? (
          <ReceiptUploadingRow
            softDisc
            testID="front-desk-receipt-uploading"
            title="Preparando foto…"
          />
        ) : (
          <ReceiptUploadingRow
            localUri={uploading.localUri}
            progress={uploading.progress}
            testID="front-desk-receipt-uploading"
          />
        )}
      </View>
    );
  }
  if (receipt === null || changing) {
    return (
      <View style={styles.choice} testID="front-desk-receipt-choice">
        <View style={styles.head}>
          <View style={styles.disc}>
            <Glyph color={colors.text} name="camera" size={22} strokeWidth={1.6} />
          </View>
          <Text style={styles.body} variant="titulo-fila">
            Comprobante
          </Text>
        </View>
        <View style={[styles.sources, tablet && styles.sourcesTablet]} testID="front-desk-sources">
          <SourceButton
            label="Fotografiar comprobante"
            onPress={() => choose("camera")}
            testID="front-desk-photograph"
          />
          <SourceButton
            label="Elegir de la galería"
            onPress={() => choose("library")}
            testID="front-desk-gallery"
          />
        </View>
      </View>
    );
  }
  return (
    <View style={[styles.underQr, styles.receipt]} testID="front-desk-receipt">
      <View style={styles.disc}>
        <Glyph color={colors.text} name="check" size={22} strokeWidth={1.6} />
      </View>
      <Text style={styles.body} variant="titulo-fila">
        Comprobante listo
      </Text>
      <TextButton
        label="Cambiar"
        onPress={() => setChanging(true)}
        style={styles.change}
        testID="front-desk-change"
      />
    </View>
  );
}

// E-P05: the two sources side by side, white with an ink outline.
function SourceButton({
  label,
  onPress,
  testID,
}: {
  label: string;
  onPress: () => void;
  testID: string;
}) {
  const tablet = useIsTablet();
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.source,
        tablet && styles.sourceTablet,
        pressed && styles.pressed,
      ]}
      testID={testID}
    >
      <Text style={styles.sourceLabel} variant="boton-chico">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1 },
  card: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    paddingVertical: spacing.mdLg,
  },
  change: { paddingRight: 0 },
  choice: { ...surfaces.controls, gap: spacing.md },
  // FIX-089: the icon stands alone, with no tinted disc behind it.
  disc: { alignItems: "center", width: 24 },
  head: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  qr: { height: undefined, width: "100%" },
  qrLine: { flex: 1 },
  qrBox: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.borderSoft,
    borderRadius: radii.inset,
    borderWidth: 1,
    height: 132,
    justifyContent: "center",
    padding: spacing.sm,
    width: 132,
  },
  receipt: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingVertical: spacing.smLg,
  },
  pressed: { opacity: 0.85 },
  // FIX-089: the secondary button, white with an ink outline.
  source: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.text,
    borderRadius: radii.button,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.sm,
  },
  sourceLabel: { textAlign: "center" },
  // E-P05: one under the other; side by side on a tablet (E-P09aT).
  sources: { flexDirection: "column", gap: spacing.smLg },
  sourcesTablet: { flexDirection: "row" },
  sourceTablet: { flex: 1 },
  // E-P05c–E-P05e: right under the QR's line, with none of its own (344u).
  underQr: { marginTop: -spacing.smLg },
});
