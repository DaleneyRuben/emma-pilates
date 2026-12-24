import {
  getGetStaffPaymentInvoiceFileUrl,
  getGetStaffPaymentInvoicePageUrl,
  type StaffInvoiceFileDto,
  formatDateTime,
} from "@pilates/api-contracts";
import {
  colors,
  FullScreenImage,
  Glyph,
  joinedCard,
  loadPrivateImageWithRatio,
  PdfInvoice,
  radii,
  spacing,
  surfaces,
  Text,
  Chevron,
} from "@pilates/mobile-core";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";

// E-D19 «Por emitir»: the double-outlined box that says what to upload. It looks
// tappable, so it is: it opens the same choice as «Elegir factura»
// (walkthrough n.º 24). E-D19c: a refused file drops the hint while the
// aviso under the box says what it takes.
export function InvoiceDropCard({
  busy,
  hint = true,
  onPress,
}: {
  busy: boolean;
  hint?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel="Sube la factura emitida"
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: busy }}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [styles.drop, pressed && styles.pressed]}
    >
      <View pointerEvents="none" style={styles.dashes} testID="invoice-drop-dashes" />
      <View style={styles.disc}>
        {busy ? (
          <ActivityIndicator accessibilityLabel="Subiendo la factura" color={colors.primary} />
        ) : (
          <Glyph name="document" size={28} strokeWidth={1.6} />
        )}
      </View>
      <Text variant="titulo-fila">{busy ? "Subiendo la factura…" : "Sube la factura emitida"}</Text>
      {hint ? <Text variant="secundario">PDF o imagen, hasta 10 MB</Text> : null}
    </Pressable>
  );
}

// E5 «Emitida»: the uploaded file and who uploaded it; a photo opens big,
// and a PDF shows its first page and opens in the app (follow-up 256 § 3).
export function InvoiceFileCard({
  file,
  paymentId,
}: {
  file: StaffInvoiceFileDto;
  paymentId: string;
}) {
  const fetcher = useStaffFetcher();
  const [open, setOpen] = useState(false);
  const photo = file.mediaType !== "application/pdf";
  const image = useQuery({
    queryKey: ["staff-invoice-file", paymentId, file.uploadedAt],
    queryFn: () => loadPrivateImageWithRatio(fetcher, getGetStaffPaymentInvoiceFileUrl(paymentId)),
    enabled: photo && open,
  });

  return (
    <View style={[styles.card, photo ? styles.withAction : null]} testID="invoice-file-card">
      <View style={styles.fileRow}>
        {photo ? (
          <View style={styles.thumb}>
            <Glyph name="camera" size={22} strokeWidth={1.4} />
          </View>
        ) : (
          <PdfInvoice
            cacheKey={["staff-invoice-pages", paymentId, file.uploadedAt]}
            compact
            fetcher={fetcher}
            fileName={file.fileName}
            pageUrl={(page) => getGetStaffPaymentInvoicePageUrl(paymentId, page)}
            // E-D29: the viewer names the file.
            title={file.fileName}
          />
        )}
        <View style={styles.fileText}>
          <Text numberOfLines={1} variant="titulo-fila">
            {file.fileName}
          </Text>
          <Text variant="secundario">
            {`Subida por ${file.uploadedByName} · ${formatDateTime(file.uploadedAt)}`}
          </Text>
        </View>
      </View>
      {photo ? (
        <Pressable
          accessibilityLabel="Ver factura"
          accessibilityRole="button"
          onPress={() => setOpen(true)}
          style={({ pressed }) => [styles.action, pressed && styles.pressed]}
        >
          <Text variant="boton-chico">Ver factura</Text>
          <Chevron flush size={16} strokeWidth={1.7} />
        </Pressable>
      ) : null}
      <FullScreenImage
        aspectRatio={image.data?.aspectRatio ?? 1}
        label="Factura ampliada"
        onClose={() => setOpen(false)}
        uri={image.data?.uri ?? null}
        visible={open}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  action: {
    alignItems: "center",
    borderTopColor: colors.hairline,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 48,
  },
  // E-D21: right under «Datos de la factura», with one line between them (344u).
  card: { ...surfaces.card, ...joinedCard(), gap: spacing.md, paddingVertical: spacing.mdLg },
  // FIX-089: the icon stands alone, with no tinted disc behind it.
  disc: { alignItems: "center", justifyContent: "center", minWidth: 28 },
  // E-D19 (344u): the dashed 400 line alone, as wide as the content.
  dashes: {
    borderColor: colors.borderStrong,
    borderRadius: radii.cell,
    borderStyle: "dashed",
    borderWidth: 1.5,
    bottom: 0,
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  drop: {
    alignItems: "center",
    gap: spacing.smd,
    paddingHorizontal: spacing.lgXl,
    paddingVertical: 22,
  },
  fileRow: { alignItems: "center", flexDirection: "row", gap: spacing.md },
  pressed: { opacity: 0.7 },
  fileText: { flex: 1, gap: 2 },
  thumb: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.borderSoft,
    borderRadius: 8,
    borderWidth: 1,
    height: 56,
    justifyContent: "center",
    width: 44,
  },
  view: { paddingRight: 0 },
  // The link's 44 pt height gives the space under it.
  withAction: { paddingBottom: 0 },
});
