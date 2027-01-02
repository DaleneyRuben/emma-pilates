import { getGetStaffInvoiceUploadPageUrl } from "@pilates/api-contracts";
import {
  colors,
  Glyph,
  maxTextScale,
  PdfInvoice,
  radii,
  spacing,
  StatePill,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, useWindowDimensions, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import type { PickedImage } from "../uploads/image-upload";
import type { PickedUpload } from "./use-picked-pdf-upload";

// A page object reads `/Type /Page`; the tree above them reads `/Type /Pages`.
const pagePattern = /\/Type\s*\/Page(?![a-z])/g;

/**
 * How many pages a picked PDF has, read from its bytes on the phone before it
 * is sent (E-D27). A compressed object stream can hide them: at least one.
 */
export function pdfPageCount(bytes: Uint8Array): number {
  let text = "";
  for (let at = 0; at < bytes.length; at += 1) text += String.fromCharCode(bytes[at]!);
  return Math.max(1, text.match(pagePattern)?.length ?? 0);
}

/** «Subiendo» in `titulo-fila` at the normal text size. */
const longestWord = 72;

const kilobytes = (bytes: number) => `${Math.max(1, Math.round(bytes / 1024))} KB`;
const pages = (count: number) => (count === 1 ? "1 página" : `${count} páginas`);

/**
 * E-D27 / E-D28 (walkthrough n.º 24): the file she chose, before it is sent,
 * like the Client's receipt (C10b): a photo by its thumbnail, which opens it
 * big; «Cambiar» and the × beside. A PDF uploads at once with its progress
 * (C10u); once up, its first page shows like a photo and opens the shared
 * dark viewer of every page (E-D29, decision 5.12), `pdfFooter` under it.
 */
export function PickedInvoiceCard({
  busy = false,
  onChange,
  onOpen,
  onRemove,
  pdfFooter,
  picked,
  sendFailed = false,
  upload = { status: "idle" },
}: {
  /** While «Subir factura» sends it, the file cannot be changed (review). */
  busy?: boolean;
  onChange: () => void;
  onOpen: () => void;
  onRemove: () => void;
  /** E-D29's «Cambiar archivo» under the PDF's pages. */
  pdfFooter?: ReactNode;
  picked: PickedImage;
  /** E-D22: a file that could not be attached stands as its icon and size. */
  sendFailed?: boolean;
  upload?: PickedUpload;
}) {
  const pdf = picked.mediaType === "application/pdf";
  const room = useFileRoom();
  return (
    <View style={styles.card} testID="invoice-picked">
      {pdf ? (
        <PickedPdf footer={pdfFooter} picked={picked} sendFailed={sendFailed} upload={upload} />
      ) : (
        <View style={[styles.file, room]}>
          <Pressable
            accessibilityLabel="Ver factura en grande"
            accessibilityRole="button"
            onPress={onOpen}
          >
            <Image source={{ uri: picked.uri }} style={styles.thumbnail} />
          </Pressable>
          <View style={styles.text}>
            <Text variant="titulo-fila">Factura lista</Text>
            <Text variant="secundario">Foto</Text>
          </View>
        </View>
      )}
      <View style={styles.actions}>
        <Pressable
          accessibilityLabel="Cambiar"
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          onPress={onChange}
          style={({ pressed }) => [styles.change, pressed && styles.pressed, busy && styles.off]}
        >
          <Text variant="boton-chico">Cambiar</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Quitar archivo"
          accessibilityRole="button"
          accessibilityState={{ disabled: busy }}
          disabled={busy}
          hitSlop={spacing.xs}
          onPress={onRemove}
          style={({ pressed }) => [styles.remove, pressed && styles.pressed, busy && styles.off]}
        >
          <Glyph color={colors.text} name="cross" size={16} strokeWidth={1.6} />
        </Pressable>
      </View>
    </View>
  );
}

/**
 * The icon and the longest word, «Subiendo», whole: with less, the buttons go
 * under the file (STB-038). A least width, since the row wraps by it and not
 * by a `flexBasis`, which it only shrinks.
 */
function useFileRoom() {
  const { fontScale } = useWindowDimensions();
  return { minWidth: 40 + spacing.md + longestWord * Math.min(fontScale, maxTextScale) };
}

function PickedPdf({
  footer,
  picked,
  sendFailed,
  upload,
}: {
  footer?: ReactNode;
  picked: PickedImage;
  sendFailed: boolean;
  upload: PickedUpload;
}) {
  const fetcher = useStaffFetcher();
  const room = useFileRoom();
  // E-D27: the thumbnail and its «Ver · N páginas» tag open the same viewer.
  const [viewing, setViewing] = useState(false);
  const fileName = picked.fileName ?? "factura.pdf";
  const icon = (
    <View style={styles.icon}>
      <Glyph
        color={upload.status === "failed" ? colors.destructivo : colors.text}
        name="document"
        size={22}
        strokeWidth={1.7}
      />
    </View>
  );
  if (upload.status === "uploading") {
    const percent = Math.round(upload.progress * 100);
    return (
      <View
        accessibilityState={{ busy: true }}
        style={[styles.file, room]}
        testID="invoice-picked-file"
      >
        {icon}
        <View style={styles.uploading}>
          <Text variant="titulo-fila">Subiendo factura</Text>
          <View style={styles.progress}>
            <View
              accessible
              accessibilityLabel="Avance de la subida"
              accessibilityRole="progressbar"
              accessibilityValue={{ max: 100, min: 0, now: percent }}
              style={styles.track}
            >
              <View style={[styles.fill, { width: `${percent}%` }]} />
            </View>
            <Text variant="secundario">{`${percent} %`}</Text>
          </View>
        </View>
      </View>
    );
  }
  const name = (
    <Text numberOfLines={1} variant="titulo-fila">
      {fileName}
    </Text>
  );
  // E-D27 (5.12 final): once up, the API draws its pages (ADR-0110); only her
  // own unattached upload is served.
  if (upload.status === "ready" && !sendFailed) {
    return (
      <View style={[styles.file, room]}>
        <PdfInvoice
          cacheKey={["staff-invoice-upload-pages", upload.assetId]}
          compact="small"
          // E-D29a: pages the API cannot draw still open, saying so.
          failedNote="No pudimos mostrar las páginas. Puedes subirla igual."
          fetcher={fetcher}
          fileName={fileName}
          footer={footer}
          onOpenChange={setViewing}
          open={viewing}
          pageUrl={(page) => getGetStaffInvoiceUploadPageUrl(upload.assetId, page)}
        />
        <View style={styles.readyText}>
          <Pressable
            accessibilityRole="button"
            hitSlop={spacing.sm}
            onPress={() => setViewing(true)}
            style={({ pressed }) => [styles.tag, pressed && styles.pressed]}
          >
            <StatePill tone="solid">{`Ver · ${pages(pdfPageCount(picked.bytes))}`}</StatePill>
          </Pressable>
          {name}
          <Text variant="secundario">{`PDF · ${kilobytes(picked.bytes.byteLength)}`}</Text>
        </View>
      </View>
    );
  }
  // E-D27b: when it did not go up, the red aviso below says so.
  return (
    <View style={[styles.file, room]}>
      {icon}
      <View style={styles.text}>
        {name}
        {upload.status === "failed" ? null : (
          <Text variant="secundario">
            {`PDF · ${pages(pdfPageCount(picked.bytes))} · ${kilobytes(picked.bytes.byteLength)}`}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: "center", flexDirection: "row", gap: spacing.md, marginLeft: "auto" },
  tag: { alignSelf: "flex-start" },
  card: {
    ...surfaces.card,
    // Right under «Datos de la factura».
    alignItems: "center",
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
  change: {
    alignItems: "center",
    borderColor: colors.text,
    borderRadius: 12,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  file: {
    alignItems: "center",
    flexBasis: 0,
    flexDirection: "row",
    flexGrow: 1,
    flexShrink: 1,
    gap: spacing.md,
  },
  fill: { backgroundColor: colors.primary, height: "100%" },
  icon: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 8,
    height: 50,
    justifyContent: "center",
    width: 40,
  },
  // They cannot be pressed while it goes up (STB-041).
  off: { opacity: 0.45 },
  pressed: { opacity: 0.7 },
  remove: {
    alignItems: "center",
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.hairline,
    borderRadius: 18,
    borderWidth: 1,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  progress: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  // E-D27: the tag, the name and the size stacked 6 pt apart.
  readyText: { alignItems: "flex-start", flex: 1, gap: spacing.smd },
  text: { flex: 1, gap: 2 },
  thumbnail: { borderRadius: radii.control, height: 48, width: 44 },
  // C10u's track: 6 pt, 50 with its hairline, filled in 600.
  track: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.hairline,
    borderRadius: 3,
    borderWidth: 1,
    flex: 1,
    height: 6,
    overflow: "hidden",
  },
  uploading: { flex: 1, gap: spacing.sm },
});
