import { Pressable, StyleSheet, View, type GestureResponderEvent } from "react-native";

import { ButtonLabel } from "./button-label";
import type { GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

type PrimaryButtonProps = {
  /** A line icon before the words, such as «upload» (kit `btn`). */
  icon?: GlyphName;
  label: string;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  /** Why it cannot be pressed, said under it while disabled (FIX-089). */
  disabledReason?: string;
  /** A request it sent is in flight (follow-up 93). */
  busy?: boolean;
  /** «compact» for the 48 pt action inside a card. */
  size?: "compact" | "regular";
  testID?: string;
  /** «error» and «destructivo» are an action that ends something (cancel,
   * close, reject): an outline in Destructivo, never filled (owner decision 10).
   * «onDark» is the solid action on a 600 ground (C17v): white with an ink label. */
  tone?: "destructivo" | "error" | "onDark" | "primary";
};

/**
 * The screen's one solid action: 600 with a white `boton` label (redesign,
 * option 3). Disabled, it turns white with a dashed 400 outline and says why
 * under it in `secundario`; the label keeps its weight.
 */
export function PrimaryButton({
  icon,
  label,
  onPress,
  disabled = false,
  disabledReason,
  busy = false,
  size = "regular",
  testID,
  tone = "primary",
}: PrimaryButtonProps) {
  // Busy keeps the fill: a disabled look would read as unavailable, not as working.
  const greyed = disabled && !busy;
  const ending = tone === "error" || tone === "destructivo";
  const onDark = tone === "onDark";
  const quiet = ending || greyed || onDark;
  const button = (
    <Pressable
      accessibilityHint={greyed ? disabledReason : undefined}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        styles.button,
        size === "compact" && styles.compact,
        ending && styles.destructivo,
        onDark && styles.onDark,
        greyed && styles.disabledButton,
      ]}
      testID={testID}
    >
      <ButtonLabel
        busy={busy}
        icon={icon}
        label={label}
        spinnerColor={ending ? colors.destructivo : quiet ? colors.primary : colors.onPrimary}
        testID="primary-button-spinner"
        tone={ending && !greyed ? "destructivo" : quiet ? "ink" : "onDark"}
      />
    </Pressable>
  );
  if (!greyed || !disabledReason) return button;
  return (
    <View style={styles.withReason}>
      {button}
      <Text style={styles.reason} variant="secundario">
        {disabledReason}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderRadius: radii.button,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: spacing.lg,
  },
  compact: {
    minHeight: 48,
  },
  destructivo: {
    backgroundColor: colors.card,
    borderColor: colors.destructivo,
  },
  disabledButton: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
  },
  onDark: { backgroundColor: colors.card, borderColor: colors.card },
  reason: { textAlign: "center" },
  withReason: { gap: spacing.smd },
});
