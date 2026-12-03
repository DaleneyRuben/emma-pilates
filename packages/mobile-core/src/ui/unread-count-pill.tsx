import { StyleSheet, View } from "react-native";

import { Text } from "./text";
import { colors, radii } from "./tokens";

// Follow-up 73: «9+» above nine.
export function unreadCountLabel(count: number): string {
  return count > 9 ? "9+" : String(count);
}

/** The unread count in rosa profundo, never Error red (follow-up 73), in `pastilla`. */
export function UnreadCountPill({
  count,
  inverted = false,
  ring = false,
  testID,
}: {
  count: number;
  /** White with a 600 count and a 1.5 pt 600 ring, on the open tab's 600 pill (E-K01). */
  inverted?: boolean;
  /** The 2 px white ring the Perfil tab badge draws over the icon. */
  ring?: boolean;
  testID?: string;
}) {
  if (count <= 0) return null;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.pill, ring && styles.ring, inverted && styles.inverted]}
      testID={testID}
    >
      <Text tone={inverted ? "ink" : "onDark"} variant="pastilla">
        {unreadCountLabel(count)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  // Board E-K01 (audit E29): on the open tab the white count keeps a rosa 600 ring.
  inverted: {
    backgroundColor: colors.card,
    borderColor: colors.primary,
    borderWidth: 1.5,
    minHeight: 20,
    minWidth: 20,
  },
  pill: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 18,
    minWidth: 18,
    paddingHorizontal: 5,
  },
  ring: {
    borderColor: colors.card,
    borderWidth: 2,
    minHeight: 22,
    minWidth: 22,
  },
});
