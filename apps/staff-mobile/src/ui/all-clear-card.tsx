import { colors, Glyph, spacing, surfaces, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * FIX-083 (Ronda 2 pick A): «Todo al día» in one small card instead of half a
 * screen, with what is clear under it. The Administrator's home and Sueldos.
 */
export function AllClearCard({ message, testID }: { message: string; testID?: string }) {
  return (
    <View
      accessibilityLabel={`Todo al día. ${message}`}
      accessible
      style={styles.card}
      testID={testID}
    >
      <Glyph color={colors.successText} name="check" size={22} strokeWidth={1.7} />
      <View style={styles.text}>
        <Text variant="titulo-fila">Todo al día</Text>
        <Text variant="secundario">{message}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  text: { flex: 1, gap: spacing.xxs },
});
