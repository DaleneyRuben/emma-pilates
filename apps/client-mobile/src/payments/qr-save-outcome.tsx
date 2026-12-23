import { colors, NoticeRow, radii, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * The transient strip of C10q3 / C10a2 after «Guardar QR»: the kit's aviso
 * with a plain check and 14/600 words, rosa 50 on the card, starting with its
 * lines (344u), and white on the enlarged view.
 */
export function QrSavedNotice({ onView = false }: { onView?: boolean }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.stretch}>
      <NoticeRow
        icon="check"
        message="QR guardado en tus fotos."
        soft={!onView}
        strong
        style={onView ? undefined : styles.betweenLines}
        testID="qr-saved-notice"
      />
    </View>
  );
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
  betweenLines: { paddingHorizontal: 0 },
  centered: { textAlign: "center" },
  failure: {
    alignSelf: "stretch",
    backgroundColor: colors.card,
    borderRadius: radii.inset,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  stretch: { alignSelf: "stretch" },
});
