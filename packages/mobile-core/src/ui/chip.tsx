import { type LayoutChangeEvent, Pressable, StyleSheet } from "react-native";

import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * Selected and unselected in palette B (BotonAPiezas, FIX-089): the chosen
 * chip is Rosa profundo, the others white with a 400 outline. Screens with
 * their own shape (a day box, a tile) spread these and draw their label with
 * `<Text tone={selected ? "onDark" : "ink"}>`: the choice changes the ground
 * and the tone, never the weight (follow-up 285, rule 4).
 */
export const chipStyles = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderWidth: 1,
  },
  boxSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
});

/**
 * A 44 pt chip (C03, 344j); «radio» for one answer of a
 * group, «tab» for one list of a screen. Its label is `pastilla` (kit `chips`, audit row 21), selected or not.
 */
export function Chip({
  accessibilityLabel,
  disabled = false,
  label,
  onLayout,
  onPress,
  role = "button",
  selected,
  testID,
}: {
  accessibilityLabel?: string;
  /** Locked on another answer, as «¿Cómo nos conociste?» under a valid code (#18). */
  disabled?: boolean;
  label: string;
  /** Where it stands in its row (`useChosenInView`). */
  onLayout?: (event: LayoutChangeEvent) => void;
  onPress: () => void;
  role?: "button" | "radio" | "tab";
  selected: boolean;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole={role}
      accessibilityState={
        role === "radio" ? { checked: selected, disabled } : { disabled, selected }
      }
      disabled={disabled}
      onLayout={onLayout}
      onPress={onPress}
      style={[
        styles.chip,
        chipStyles.box,
        selected && chipStyles.boxSelected,
        disabled && !selected && styles.locked,
      ]}
      testID={testID}
    >
      <Text tone={selected ? "onDark" : "ink"} variant="pastilla">
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // C01b5 (follow-up 349): an answer the code already gave leaves the rest dashed.
  locked: { borderColor: colors.borderStrong, borderStyle: "dashed" },
  chip: {
    alignItems: "center",
    borderRadius: radii.pill,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
  },
});
