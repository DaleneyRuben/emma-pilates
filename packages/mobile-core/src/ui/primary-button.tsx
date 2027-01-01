import { Pressable, StyleSheet, type GestureResponderEvent } from "react-native";

import { ButtonLabel } from "./button-label";
import type { GlyphName } from "./glyph";
import { colors, radii, spacing } from "./tokens";

type PrimaryButtonProps = {
  /** What a screen reader says when the words need a name («WhatsApp a Carla Mendoza»). */
  accessibilityLabel?: string;
  /** A line icon before the words, such as «upload» (kit `btn`). */
  icon?: GlyphName;
  label: string;
  /** The payment's larger line icon (follow-up 361). */
  largeIcon?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  disabled?: boolean;
  /** Why it cannot be pressed: while disabled the button says it as its label
   * («Sin clases en tu plan»), and keeps it as the hint (design principles §3.5). */
  disabledReason?: string;
  /** A request it sent is in flight (follow-up 93). */
  busy?: boolean;
  /** «compact» for the 48 pt action inside a card, «large» for the 56 pt one of «Invita a una amiga»,
   * «stage» for the 54 pt one under Inicio's big drawing, «tall» for a tablet's 60. */
  size?: "compact" | "large" | "regular" | "small" | "stage" | "tall";
  testID?: string;
  /** 344q: beside another button, 8 pt at each side so its words stay on one line;
   * «narrow» 4, where a phone of 360 points still breaks them (1-60). */
  tight?: boolean | "narrow";
  /** «error» and «destructivo» are an action that ends something (cancel,
   * close, reject): an outline in Destructivo, never filled (owner decision 10).
   * «onDark» is the solid action on a 600 ground (C17v): white with an ink label. */
  tone?: "destructivo" | "error" | "onDark" | "primary";
};

/**
 * The screen's one solid action: 600 with a white `boton` label (redesign,
 * option 3). Disabled, whatever its tone, it is that solid button at 40 % (owner,
 * 2026-12-22); with a reason the reason is its label, never a loose line beside it.
 */
export function PrimaryButton({
  accessibilityLabel,
  icon,
  label,
  largeIcon,
  onPress,
  disabled = false,
  disabledReason,
  busy = false,
  size = "regular",
  testID,
  tight = false,
  tone = "primary",
}: PrimaryButtonProps) {
  // Busy keeps the fill: a disabled look would read as unavailable, not as working.
  const greyed = disabled && !busy;
  // 1.7.0 (344n/344p): no white pieces on rose cards, so «onDark» is the solid button too.
  const ending = !greyed && (tone === "error" || tone === "destructivo");
  const reason = greyed && disabledReason ? disabledReason : undefined;
  return (
    <Pressable
      accessibilityHint={reason}
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      // Android would fade the fill and the label apart, and the label would read fainter.
      needsOffscreenAlphaCompositing
      style={[
        styles.button,
        size === "compact" && styles.compact,
        size === "small" && styles.small,
        size === "large" && styles.large,
        size === "stage" && styles.stage,
        size === "tall" && styles.tall,
        tight !== false && styles.tight,
        tight === "narrow" && styles.narrow,
        ending && styles.destructivo,
        greyed && styles.disabled,
      ]}
      testID={testID}
    >
      <ButtonLabel
        busy={busy}
        icon={icon}
        largeIcon={largeIcon}
        label={reason ?? label}
        spinnerColor={ending ? colors.destructivo : colors.onPrimary}
        testID="primary-button-spinner"
        tone={ending ? "destructivo" : "button"}
        // 344j: the largest label is the solid button's only; an outlined one is SemiBold 16.
        variant={size === "small" ? "boton-chico" : ending ? "boton-contorno" : "boton"}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderColor: colors.primary,
    borderRadius: radii.button,
    borderStyle: "solid",
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 52,
    // Said here too: Android keeps a style that no style resets (AFT-043).
    opacity: 1,
    paddingHorizontal: spacing.lg,
    // Room over and under a label of two lines.
    paddingVertical: spacing.sm,
  },
  compact: {
    minHeight: 48,
  },
  stage: { minHeight: 54 },
  tall: { minHeight: 60 },
  destructivo: {
    backgroundColor: colors.card,
    borderColor: colors.destructivo,
  },
  disabled: { opacity: 0.4 },
  large: { minHeight: 56 },
  narrow: { paddingHorizontal: spacing.xs },
  small: { minHeight: 44 },
  tight: { paddingHorizontal: spacing.sm },
});
