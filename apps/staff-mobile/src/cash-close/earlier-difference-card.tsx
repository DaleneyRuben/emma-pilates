import type { CashCloseDto } from "@pilates/api-contracts";
import { Chevron, colors, radii, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { earlierDifference } from "./cash-close-explanation";

/** 17B: over the count, the latest day of the last seven whose difference has no answer. */
export function EarlierDifferenceCard({
  close,
  onPress,
  today,
}: {
  close: CashCloseDto;
  onPress: (close: CashCloseDto) => void;
  /** The business date being closed. */
  today: string;
}) {
  const title = earlierDifference(close, today);
  return (
    <Pressable
      accessibilityLabel={`${title}. ¿Qué pasó?`}
      accessibilityRole="button"
      onPress={() => onPress(close)}
      style={styles.card}
      testID="earlier-difference"
    >
      <View style={styles.words}>
        <Text tone="onRose" variant="titulo-seccion">
          {title}
        </Text>
        <Text tone="onRose" variant="cuerpo">
          ¿Qué pasó?
        </Text>
      </View>
      <Chevron size={18} tone="onRose" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    alignItems: "center",
    backgroundColor: colors.emphasis,
    borderRadius: radii.button,
    flexDirection: "row",
    gap: spacing.md,
    marginTop: spacing.xs,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  words: { flex: 1 },
});
