import { formatListDate, type PayoutQrDto } from "@pilates/api-contracts";
import {
  colors,
  FullScreenImage,
  Glyph,
  QueryFailure,
  radii,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { useState } from "react";
import { ActivityIndicator, Image, Pressable, StyleSheet, View } from "react-native";

import { usePayoutQrImage } from "./use-payout-qr-image";

const box = 200;

/**
 * Her QR whole on a white box between two lines (follow-up 95's rule: never
 * cropped, dark on light so it scans). E-M09: the day she uploaded it under
 * it; E-M08: dimmed while Administration has a problem with it, sharing the
 * line of the notice over it.
 */
export function PayoutQrCard({ qr }: { qr: PayoutQrDto }) {
  const image = usePayoutQrImage(qr.imageUrl, "readable");
  const [enlarged, setEnlarged] = useState(false);
  const ratio = image.data?.aspectRatio ?? 1;
  const size =
    ratio >= 1 ? { width: box, height: box / ratio } : { width: box * ratio, height: box };
  const flagged = qr.problem != null;
  // E-M08: a flagged QR shows dimmed with no line; the problem card says why.
  const line = flagged ? null : `Subido el ${formatListDate(String(qr.uploadedAt))}`;

  if (image.data === undefined && image.isError) {
    return (
      <View style={styles.card} testID="payout-qr-card">
        <View style={styles.failure} testID="payout-qr-failure">
          <QueryFailure
            label="No pudimos cargar tu QR."
            onRetry={() => void image.refetch()}
            variant="inCard"
          />
        </View>
      </View>
    );
  }
  return (
    <View style={styles.card} testID="payout-qr-card">
      <View style={[styles.qrBox, flagged && styles.dimmed]}>
        {image.data === undefined ? (
          <View style={[styles.placeholder, { width: box, height: box }]}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <Pressable
            accessibilityHint="Toca para ampliarlo."
            accessibilityLabel="Tu QR de cobro"
            accessibilityRole="imagebutton"
            onPress={() => setEnlarged(true)}
          >
            <Image resizeMode="contain" source={{ uri: image.data.uri }} style={size} />
          </Pressable>
        )}
      </View>
      {line === null ? null : (
        <View style={styles.state}>
          <Glyph color={colors.text} name="check" size={18} strokeWidth={1.5} />
          {/* The standing in words and weight, in the one ink (follow-up 285). */}
          <Text style={styles.stateText} variant="titulo-fila">
            {line}
          </Text>
        </View>
      )}
      <FullScreenImage
        aspectRatio={ratio}
        framed
        label="Tu QR de cobro"
        note={line ?? undefined}
        onClose={() => setEnlarged(false)}
        title="Tu QR de cobro"
        tone="light"
        uri={image.data?.uri ?? null}
        visible={enlarged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.card,
    alignItems: "center",
    gap: spacing.md,
    paddingBottom: spacing.lg,
    paddingTop: 22,
  },
  // E-M09: the QR on white with a 1 pt 200 ring, so it scans.
  qrBox: {
    backgroundColor: colors.white,
    borderColor: colors.borderSoft,
    borderRadius: radii.inset,
    borderWidth: 1,
    padding: spacing.md,
  },
  // E-M08: the QR at 45 %, so nobody takes it for one that pays.
  dimmed: { opacity: 0.45 },
  // «Reintentar» as wide as «Cambiar QR» under it.
  failure: { alignSelf: "stretch" },
  placeholder: { alignItems: "center", justifyContent: "center" },
  state: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
  stateText: { flexShrink: 1 },
});
