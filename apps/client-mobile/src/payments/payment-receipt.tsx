import { brand, Chevron, colors, Glyph, radii, Text } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import type { PaymentLayout } from "./payment-layout";
import type { ReceiptState } from "./receipt-row";

/**
 * «2 · Sube tu comprobante» (follow-up 362): always a row to tap, saved QR or
 * not; then her photo, being prepared, on its way up, or ready to send.
 */
export function PaymentReceiptLayer({
  layout,
  onAttach,
  onOpen,
  onRemove,
  receipt,
}: {
  layout: PaymentLayout;
  onAttach: () => void;
  onOpen: () => void;
  /** Takes the photo away, and stops it while it goes up. */
  onRemove: () => void;
  receipt: ReceiptState;
}) {
  const { row } = layout.layer;
  if (receipt.status === "empty") {
    return (
      <Pressable
        accessibilityLabel="Sube tu comprobante de transferencia"
        accessibilityRole="button"
        onPress={onAttach}
        style={[styles.row, { minHeight: row }]}
        testID="payment-receipt"
      >
        <Text style={styles.words} variant={layout.look.step}>
          2 · Sube tu comprobante
        </Text>
        <Chevron flush size={18} strokeWidth={1.7} />
      </Pressable>
    );
  }
  const preparing = "preparing" in receipt;
  const uploading = receipt.status === "uploading";
  const progress = uploading && !preparing ? receipt.progress : undefined;
  const percent = progress === undefined ? undefined : Math.round(progress * 100);
  const localUri = preparing ? undefined : receipt.localUri;
  const stacked = layout.stacked && !uploading;
  const change = (
    <Pressable
      accessibilityLabel="Cambiar"
      accessibilityRole="button"
      hitSlop={4}
      onPress={onAttach}
      style={({ pressed }) => [styles.change, pressed && styles.pressed]}
    >
      <Text variant="boton-chico" tone="link">
        Cambiar
      </Text>
    </Pressable>
  );
  return (
    <View
      accessibilityState={uploading ? { busy: true } : undefined}
      style={[styles.row, { minHeight: row }, stacked && styles.stacked]}
      testID="payment-receipt"
    >
      <Thumbnail onOpen={uploading ? undefined : onOpen} uri={localUri} />
      <View style={styles.words}>
        <Text variant="capa-titulo-19">Tu comprobante</Text>
        <Text variant="paso-15">
          {preparing
            ? "Preparando foto…"
            : !uploading
              ? "Falta enviarlo"
              : percent === undefined
                ? "Subiendo"
                : `Subiendo · ${percent} %`}
        </Text>
        {uploading && percent !== undefined ? <Progress percent={percent} /> : null}
        {stacked ? <View style={styles.changeUnder}>{change}</View> : null}
      </View>
      {uploading || stacked ? null : change}
      {preparing ? null : (
        <Pressable
          accessibilityLabel="Quitar comprobante"
          accessibilityRole="button"
          onPress={onRemove}
          style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
        >
          <Glyph color={colors.text} name="cross" size={18} strokeWidth={1.7} />
        </Pressable>
      )}
    </View>
  );
}

function Thumbnail({ onOpen, uri }: { onOpen?: () => void; uri: string | undefined }): ReactNode {
  const picture =
    uri === undefined ? (
      <View style={[styles.thumbnail, styles.blank]} testID="payment-receipt-blank">
        <Glyph color={brand.rosaProfundo} name="document" size={20} strokeWidth={1.7} />
      </View>
    ) : (
      <Image
        accessibilityLabel="Comprobante adjunto"
        // A picked photo is full size: Android decodes it downsampled (test session, #405).
        fadeDuration={0}
        resizeMethod="resize"
        source={{ uri }}
        style={styles.thumbnail}
        testID="payment-receipt-photo"
      />
    );
  if (onOpen === undefined) return picture;
  return (
    <Pressable
      accessibilityLabel="Ver comprobante en grande"
      accessibilityRole="button"
      onPress={onOpen}
    >
      {picture}
    </Pressable>
  );
}

function Progress({ percent }: { percent: number }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ max: 100, min: 0, now: percent }}
      accessible
      style={styles.track}
    >
      <View style={[styles.done, { width: `${percent}%` }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  blank: { alignItems: "center", backgroundColor: colors.card, justifyContent: "center" },
  change: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 36,
    paddingHorizontal: 15,
  },
  changeUnder: { alignItems: "flex-start", marginTop: 7 },
  done: { backgroundColor: brand.rosaProfundo, borderRadius: 3, height: 6 },
  pressed: { opacity: 0.7 },
  remove: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    marginRight: -8,
    width: 36,
  },
  row: { alignItems: "center", flexDirection: "row", gap: 12, paddingVertical: 12 },
  stacked: { alignItems: "flex-start", paddingBottom: 16, paddingTop: 20 },
  thumbnail: {
    borderColor: brand.outline,
    borderRadius: 10,
    borderWidth: 1,
    height: 56,
    width: 44,
  },
  track: { backgroundColor: colors.card, borderRadius: 3, height: 6, marginTop: 8 },
  words: { flex: 1, minWidth: 0 },
});
