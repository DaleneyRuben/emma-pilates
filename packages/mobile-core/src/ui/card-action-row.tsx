import { StyleSheet, View } from "react-native";

import { TextButton } from "./text-button";
import { colors, spacing } from "./tokens";

type CardAction = {
  disabled?: boolean;
  /** Said in place of the label while disabled (tester OBS18). */
  disabledReason?: string;
  label: string;
  onPress: () => void;
  testID?: string;
};

export type CardActionRowProps = CardAction & {
  /** A second action, drawn before the main one (E-R07 «Cambiar de clase»). */
  secondary?: CardAction;
};

/** Spread into a card that ends in a `CardActionRow`: the button's height gives the space. */
export const cardWithActionRow = { paddingBottom: spacing.xs } as const;

/**
 * A card's action (follow-up 226 §1): an Arena hairline, then a right-aligned
 * text button, 44 tall with 12 side padding, no fill and no border; with a
 * `secondary` action the two sit side by side on the right (E-R07).
 */
export function CardActionRow({
  disabled,
  disabledReason,
  label,
  onPress,
  secondary,
  testID,
}: CardActionRowProps) {
  return (
    <View style={styles.row}>
      {secondary === undefined ? null : (
        <TextButton
          disabled={secondary.disabled}
          disabledReason={secondary.disabledReason}
          label={secondary.label}
          onPress={secondary.onPress}
          style={styles.button}
          testID={secondary.testID}
          textAlign="right"
        />
      )}
      <TextButton
        disabled={disabled}
        disabledReason={disabledReason}
        label={label}
        onPress={onPress}
        style={[styles.button, secondary === undefined ? null : styles.keepWidth]}
        testID={testID}
        textAlign="right"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Tester NEW-A: a long disabled reason wraps inside the card.
  button: { flexShrink: 1, paddingHorizontal: spacing.md },
  // Tester NEW-F: beside a second action the short main one keeps its width,
  // so «Cancelar» never breaks mid-word; only the second one wraps.
  keepWidth: { flexShrink: 0 },
  row: {
    borderTopColor: colors.hairline,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "flex-end",
  },
});
