import {
  Chevron,
  colors,
  Glyph,
  radii,
  ReceiptUploadingRow,
  spacing,
  Text,
} from "@pilates/mobile-core";
import { Image, Pressable, StyleSheet, View } from "react-native";

/** Where the receipt stands: none yet, uploading with its progress, or attached. */
export type ReceiptState =
  | { status: "empty" }
  | { localUri?: string; progress?: number; status: "uploading" }
  // Back from the picker, its photo not here yet (test session, Android).
  | { preparing: true; status: "uploading" }
  | { localUri: string; status: "ready" };

/** The row's state from an attached receipt and an upload in flight. */
export const receiptStateOf = (
  receipt: { localUri: string } | null,
  uploading: boolean,
): ReceiptState =>
  uploading
    ? { status: "uploading" }
    : receipt === null
      ? { status: "empty" }
      : { localUri: receipt.localUri, status: "ready" };

/**
 * C10's «Elegir comprobante» row; C10u's upload with its progress
 * (walkthrough n.º 7); C10b's «Comprobante listo» with a visible «Cambiar»,
 * the ×, and a thumbnail that opens it big (n.º 23). Only those controls are
 * buttons: the row itself no longer is.
 */
export function ReceiptRow({
  note,
  onAttach,
  onOpen,
  onRemove,
  receipt,
  testID = "payment-receipt",
}: {
  /** Under «Comprobante listo»: «Falta enviarlo» (I2-pago-foto). */
  note?: string;
  onAttach: () => void;
  /** Opens the receipt big (C10v); without it the thumbnail is only a picture. */
  onOpen?: () => void;
  onRemove: () => void;
  receipt: ReceiptState;
  testID?: string;
}) {
  if (receipt.status === "empty") {
    return (
      <Pressable
        accessibilityLabel="Sube tu comprobante de transferencia"
        accessibilityRole="button"
        onPress={onAttach}
        style={styles.row}
        testID={testID}
      >
        <View style={styles.icon}>
          <Glyph color={colors.text} name="upload" size={18} strokeWidth={1.7} />
        </View>
        {/* Round 2 (C10): the title alone, no «JPG o PNG · hasta 5 MB». */}
        <Text style={styles.body} variant="titulo-fila">
          Elegir comprobante
        </Text>
        <Chevron flush size={16} strokeWidth={1.7} tone="muted" />
      </Pressable>
    );
  }
  if (receipt.status === "uploading") {
    if ("preparing" in receipt) {
      return <ReceiptUploadingRow testID={testID} title="Preparando foto…" />;
    }
    return (
      <ReceiptUploadingRow
        localUri={receipt.localUri}
        progress={receipt.progress}
        testID={testID}
      />
    );
  }
  const thumbnail = (
    <Image
      accessibilityLabel="Comprobante adjunto"
      source={{ uri: receipt.localUri }}
      style={styles.thumbnail}
    />
  );
  return (
    <View style={[styles.row, styles.readyRow]} testID={testID}>
      {onOpen === undefined ? (
        thumbnail
      ) : (
        <Pressable
          accessibilityLabel="Ver comprobante en grande"
          accessibilityRole="button"
          onPress={onOpen}
        >
          {thumbnail}
        </Pressable>
      )}
      {/* Shrinks a little rather than cut on a narrow phone or a large text size. */}
      <View style={styles.body}>
        <Text adjustsFontSizeToFit minimumFontScale={0.8} numberOfLines={1} variant="compacto-600">
          Comprobante listo
        </Text>
        {note === undefined ? null : <Text variant="compacto">{note}</Text>}
      </View>
      <View style={styles.readyActions} testID="receipt-ready-actions">
        <Pressable
          accessibilityLabel="Cambiar"
          accessibilityRole="button"
          onPress={onAttach}
          style={({ pressed }) => [styles.change, pressed && styles.pressed]}
        >
          <Text variant="boton-chico">Cambiar</Text>
        </Pressable>
        <Pressable
          accessibilityLabel="Quitar comprobante"
          accessibilityRole="button"
          hitSlop={spacing.xs}
          onPress={onRemove}
          style={({ pressed }) => [styles.remove, pressed && styles.pressed]}
        >
          <View style={styles.removeGlyph}>
            <Glyph color={colors.text} name="cross" size={16} strokeWidth={1.6} />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  // Redesign C10b: «Cambiar» a 44 pt pill outlined in 400.
  change: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.md,
  },
  // Redesign C10: the glyph on a 36 pt 100 disc.
  icon: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  pressed: { opacity: 0.7 },
  readyActions: { alignItems: "center", flexDirection: "row" },
  readyRow: { gap: spacing.sm },
  // C10b (344u): a bare × ending with the lines. Its 44 pt target stays inside
  // the row, as the scroll view cuts any touch past the column.
  remove: { alignItems: "flex-end", height: 44, justifyContent: "center", width: 44 },
  removeGlyph: { marginRight: -spacing.xs },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.sm,
  },
  thumbnail: { borderRadius: radii.control, height: 48, width: 44 },
});
