import { Pressable, StyleSheet } from "react-native";

import { ButtonLabel } from "./button-label";
import type { GlyphName } from "./glyph";
import { brand, colors, radii, spacing } from "./tokens";

/**
 * The secondary action of the cards and confirmation sheets: white with a
 * 1.5 pt 600 outline and an ink `boton` label. The destructive tone is the
 * same outline in Destructivo (owner decision 10). Disabled, the outline turns
 * dashed 400; the label keeps its weight. «compact» is the 44 pt one inside a
 * card, its words in `boton-chico` (E-C12a).
 */
export function OutlinedButton({
  accessibilityLabel,
  bare = false,
  busy = false,
  disabled = false,
  icon,
  label,
  onPress,
  size = "regular",
  testID,
  tight = false,
  tone = "primary",
}: {
  /** What a screen reader says when the words need a name («WhatsApp a Carla Mendoza»). */
  accessibilityLabel?: string;
  /** No white fill, straight on the ground (C29). */
  bare?: boolean;
  busy?: boolean;
  disabled?: boolean;
  /** A line icon before the words, as the kit's `btn` draws it (follow-up 332). */
  icon?: GlyphName;
  label: string;
  onPress: () => void;
  /** «medium»: 48 pt, radius 16, with the `boton-chico` label (E-D36). «compact»: 44 pt with the `boton-chico` label, inside an aviso (C01e2) or a card (E-C12a). */
  size?: "compact" | "medium" | "regular";
  testID?: string;
  /** Two side by side (E-D36 «acciones-qr»): 8 pt inside the outline, so the words keep one line. */
  tight?: boolean;
  /** «rose» is the 56 pt one in Rosa profundo that ends a page (follow-up 361). */
  tone?: "primary" | "error" | "rose";
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: disabled || busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={[
        styles.outlined,
        bare && styles.bare,
        size === "compact" && styles.compact,
        size === "medium" && styles.medium,
        tight && styles.tight,
        tone === "error" && styles.destructivo,
        tone === "rose" && styles.rose,
        disabled && !busy && styles.outlinedDisabled,
      ]}
      testID={testID}
    >
      <ButtonLabel
        busy={busy}
        icon={icon}
        label={label}
        spinnerColor={tone === "error" ? colors.destructivo : colors.text}
        tone={disabled || tone === "primary" ? "ink" : tone === "error" ? "destructivo" : "link"}
        variant={tone === "rose" ? "boton" : size === "regular" ? "boton-contorno" : "boton-chico"}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  outlined: {
    alignItems: "center",
    backgroundColor: colors.card,
    // Open question 7: a 1.5 pt Plomo outline with a Plomo label.
    borderColor: colors.fieldBorder,
    borderRadius: radii.button,
    // AFT-043: Android keeps a dashed style no style resets.
    borderStyle: "solid",
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 52,
    paddingHorizontal: 18,
    paddingVertical: spacing.sm,
  },
  bare: { backgroundColor: "transparent" },
  compact: { minHeight: 44, paddingHorizontal: 16 },
  medium: { borderRadius: 16, minHeight: 48, paddingHorizontal: 16 },
  destructivo: { borderColor: colors.destructivo },
  rose: { borderColor: brand.rosaProfundo, minHeight: 56 },
  tight: { paddingHorizontal: spacing.sm },
  outlinedDisabled: {
    borderColor: colors.borderStrong,
    borderStyle: "dashed",
  },
});
