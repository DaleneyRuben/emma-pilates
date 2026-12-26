import { StyleSheet, View } from "react-native";

import { Text } from "./text";
import { TextButton } from "./text-button";
import { spacing } from "./tokens";

type SectionAction = {
  /** Its arrow, the tip on the end of the lines under it (344u). */
  arrow?: boolean;
  label: string;
  onPress: () => void;
  testID?: string;
};

/**
 * A list's title on the ground (redesign, kit `sec`): `titulo-seccion` on the
 * left, 12 above the group, and on the right either a count in
 * `compacto-600` on the title's baseline or one link vertically centred with
 * the title (owner round 3, item 1; E-N05 «Pedir días libres»).
 */
export function SectionTitle({
  action,
  children,
  gap = spacing.md,
  right,
  testID,
}: {
  action?: SectionAction;
  children: string;
  /** The room under it: less, or 0 inside a column whose own gap gives it. */
  gap?: number;
  right?: string;
  testID?: string;
}) {
  return (
    <View
      style={[styles.row, { marginBottom: gap }, action !== undefined && styles.withAction]}
      testID={testID}
    >
      <Text accessibilityRole="header" style={styles.title} variant="titulo-seccion">
        {children}
      </Text>
      {right === undefined ? null : <Text variant="compacto-600">{right}</Text>}
      {action === undefined ? null : (
        <TextButton
          label={action.label}
          onPress={action.onPress}
          style={styles.action}
          testID={action.testID}
          trailingChevron={action.arrow === true ? "flush" : false}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // The link's own 8 pt inset reaches the cards' edge.
  action: { marginRight: -spacing.sm },
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    // Walkthrough n.º 8: on the cards' edge, with no inset of its own.
    paddingTop: spacing.smd,
  },
  title: { flexShrink: 1 },
  withAction: { alignItems: "center" },
});
