import { StyleSheet, View } from "react-native";

import { Text } from "./text";
import { spacing } from "./tokens";

/**
 * A list's title on the ground (redesign, kit `sec`): `titulo-lista` on the
 * left, an optional count in `compacto-600` on the right, 12 above the group.
 */
export function SectionTitle({
  children,
  right,
  testID,
}: {
  children: string;
  right?: string;
  testID?: string;
}) {
  return (
    <View style={styles.row} testID={testID}>
      <Text accessibilityRole="header" style={styles.title} variant="titulo-lista">
        {children}
      </Text>
      {right === undefined ? null : <Text variant="compacto-600">{right}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    // Walkthrough n.º 8: on the cards' edge, with no inset of its own.
    marginBottom: spacing.md,
    paddingTop: spacing.smd,
  },
  title: { flexShrink: 1 },
});
