import { brand, colors, Glyph, NoticeRow, PrimaryButton, spacing } from "@pilates/mobile-core";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { QrBone } from "./payment-loading";

/** What stands on the QR's corner reaches this far past its card. */
const reach = { bottom: 16, side: 28 };

/**
 * The studio's QR of every payment (rule R16): whole on its white card, with
 * the round «Ampliar» on its corner. It did not load: the failure and «Reintentar».
 */
export function QrPlace({
  failed,
  onEnlarge,
  onRetry,
  ratio,
  side,
  uri,
}: {
  failed: boolean;
  onEnlarge: () => void;
  onRetry: () => void;
  ratio: number;
  side: number;
  uri: string | null;
}) {
  const size =
    ratio >= 1 ? { height: side / ratio, width: side } : { height: side, width: side * ratio };
  if (uri === null && failed) {
    return (
      <View style={[styles.failure, { minHeight: side + 28 }]} testID="qr-failure">
        <NoticeRow danger message="No pudimos cargar el QR del estudio." />
        <PrimaryButton label="Reintentar" onPress={onRetry} size="compact" />
      </View>
    );
  }
  return (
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
            onPress={onEnlarge}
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
            onPress={onEnlarge}
            style={styles.enlarge}
          >
            <Glyph color={brand.rosaProfundo} name="expand" size={19} strokeWidth={1.7} />
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 24, padding: 14 },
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
  loading: { opacity: 0.75 },
  // Android gives a control no touch outside its parent, so the parent holds it whole.
  place: {
    alignSelf: "center",
    marginTop: 13,
    paddingBottom: reach.bottom,
    paddingHorizontal: reach.side,
  },
});
