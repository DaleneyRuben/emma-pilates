import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

/**
 * The kit's `smallBtn`: a white pill with a 1 pt 400 outline, an optional
 * 16 pt line icon and its words in `boton-chico`, 44 pt tall. Used for a
 * screen's one header action, such as «Marcar leídas» (C19).
 */
export function SmallButton({
  accessibilityLabel,
  disabled = false,
  icon,
  label,
  onPress,
  style,
  testID,
}: {
  /** What a screen reader says when the word needs more («Editar código»). */
  accessibilityLabel?: string;
  disabled?: boolean;
  icon?: GlyphName;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, (pressed || disabled) && styles.dimmed, style]}
      testID={testID}
    >
      {icon === undefined ? null : (
        <Glyph color={colors.text} name={icon} size={16} strokeWidth={1.7} />
      )}
      <Text variant="boton-chico">{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smd,
    minHeight: 44,
    paddingHorizontal: spacing.mdLg,
  },
  dimmed: { opacity: 0.6 },
});
