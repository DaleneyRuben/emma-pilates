import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "./text";
import { spacing } from "./tokens";

type TextButtonProps = {
  disabled?: boolean;
  /**
   * Why it cannot be pressed (tester OBS18): while disabled the link says it
   * in its words and its hint, as «Cambiar de clase · desde 2 h 30 antes».
   */
  disabledReason?: string;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** How a label that wraps lines up (tester NEW-A: right in a card's action row). */
  textAlign?: "center" | "right";
  /**
   * White on a 600 hero (E-F13), or Destructivo inside a failure notice
   * (E-F01c) or for a link that removes something («Quitar factura», E-D21),
   * instead of ink.
   */
  tone?: "destructivo" | "ink" | "onDark";
};

/**
 * A standalone link or action, such as «Volver» or «¿Olvidaste tu
 * contraseña?» (follow-up 285): `enlace`, Work Sans 14 · 700, underlined, in
 * ink, with a 44 pt tap height.
 */
export function TextButton({
  disabled = false,
  disabledReason,
  label,
  onPress,
  style,
  testID,
  textAlign,
  tone = "ink",
}: TextButtonProps) {
  const reason = disabled && disabledReason ? disabledReason : undefined;
  return (
    <Pressable
      accessibilityHint={reason}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={spacing.sm}
      onPress={onPress}
      style={[styles.button, style]}
      testID={testID}
    >
      {/* Tester OBS18: an off link keeps the one ink but loses its underline. */}
      <Text
        style={textAlign === undefined ? undefined : { textAlign }}
        tone={tone}
        variant={disabled ? "boton-chico" : "enlace"}
      >
        {reason ?? label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
});
