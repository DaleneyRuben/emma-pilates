import { BrandToast, colors, radii, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** After «Guardar QR» (C10q3, C10a2): the dark strip of every other notice. */
export function QrSavedNotice() {
  return <BrandToast brief inline testID="qr-saved-notice" title="QR guardado en tus fotos" />;
}

/**
 * The Error line under the action when saving was refused or failed. It sits
 * on its own white strip because the enlarged view's ground is 100, where a
 * `secundario` line may not stand (follow-up 285, rule 3). Round 2 (C10a3,
 * C10e): an error, so destructivo.
 */
export function QrSaveFailure() {
  return (
    <View style={styles.failure}>
      <Text
        accessibilityLiveRegion="polite"
        style={styles.centered}
        tone="destructivo"
        variant="secundario"
      >
        No pudimos guardar el QR. Permite que Emma Pilates Studio agregue fotos en Ajustes.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  failure: {
    alignSelf: "stretch",
    backgroundColor: colors.card,
    borderRadius: radii.inset,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
