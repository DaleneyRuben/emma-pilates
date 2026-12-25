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
  ring = false,
  testID,
}: {
  count: number;
  /** The 2 px white ring the Perfil tab badge draws over the icon. */
  ring?: boolean;
  testID?: string;
}) {
  if (count <= 0) return null;

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.pill, ring && styles.ring]}
      testID={testID}
    >
      <Text tone="onDark" variant="pastilla">
        {unreadCountLabel(count)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 20,
    minWidth: 20,
    paddingHorizontal: 5,
  },
  ring: {
    borderColor: colors.card,
    borderWidth: 2,
    minHeight: 22,
    minWidth: 22,
  },
});
