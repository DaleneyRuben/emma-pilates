import { Image, StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * C10u (walkthrough n.º 7): a receipt on its way up, with the picked photo,
 * «Subiendo comprobante» and how far it got. The Client's payment and the
 * Assistant's «Registrar pago» by QR share it. It offers nothing to tap, so
 * a second receipt cannot start while this one uploads.
 */
export function ReceiptUploadingRow({
  localUri,
  progress,
  softDisc = false,
  testID,
  title = "Subiendo comprobante",
}: {
  localUri?: string;
  /** E-M11 says «Subiendo tu QR». */
  title?: string;
  /** 0 to 1; absent while the size is not known yet. */
  progress?: number;
  /** E-P05c draws the upload on a rosa 50 disc instead of rosa 100. */
  softDisc?: boolean;
  testID?: string;
}) {
  const percent = progress === undefined ? undefined : Math.round(progress * 100);
  return (
    <View accessibilityState={{ busy: true, disabled: true }} style={styles.row} testID={testID}>
      {localUri === undefined ? (
        <View
          style={[styles.icon, softDisc && styles.softIcon]}
          testID={testID === undefined ? undefined : `${testID}-disc`}
        >
          <Glyph color={colors.text} name="upload" size={18} strokeWidth={1.7} />
        </View>
      ) : (
        <Image
          // A picked photo is full size: Android decodes it downsampled and
          // draws it without the default fade (test session, #405).
          fadeDuration={0}
          resizeMethod="resize"
          source={{ uri: localUri }}
          style={styles.thumbnail}
          testID="receipt-uploading-photo"
        />
      )}
      <View style={styles.body}>
        <Text variant="titulo-fila">{title}</Text>
        {percent === undefined ? null : (
          <View
            accessible
            accessibilityLabel="Avance de la subida"
            accessibilityRole="progressbar"
            accessibilityValue={{ max: 100, min: 0, now: percent }}
            style={styles.track}
          >
            <View style={[styles.fill, { width: `${percent}%` }]} />
          </View>
        )}
      </View>
      {percent === undefined ? null : <Text variant="titulo-fila">{`${percent} %`}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.sm },
  fill: { backgroundColor: colors.text, height: "100%" },
  // C10u2: the glyph on a 36 pt rosa 100 disc, as ReceiptRow draws it.
  icon: {
    alignItems: "center",
    backgroundColor: colors.hairline,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  softIcon: { backgroundColor: colors.surfaceSubtle },
  thumbnail: { borderRadius: radii.control, height: 56, width: 44 },
  track: {
    backgroundColor: colors.surfaceSubtle,
    borderColor: colors.hairline,
    borderRadius: 3,
    borderWidth: 1,
    height: 6,
    overflow: "hidden",
  },
});
