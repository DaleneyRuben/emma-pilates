import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "./text";
import { spacing } from "./tokens";

type TextButtonProps = {
  disabled?: boolean;
  label: string;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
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
  label,
  onPress,
  style,
  testID,
  tone = "ink",
}: TextButtonProps) {
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={spacing.sm}
      onPress={onPress}
      style={[styles.button, style]}
      testID={testID}
    >
      <Text tone={tone} variant="enlace">
        {label}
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
