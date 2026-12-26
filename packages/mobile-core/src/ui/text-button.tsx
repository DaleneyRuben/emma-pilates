import { Pressable, StyleSheet, type StyleProp, type ViewStyle } from "react-native";

import { Chevron } from "./chevron";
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
  /** «large» for the 16 pt link under a solid button (follow-up 360). */
  size?: "large" | "regular";
  style?: StyleProp<ViewStyle>;
  testID?: string;
  /** How a label that wraps lines up (tester NEW-A: right in a card's action row). */
  textAlign?: "center" | "right";
  /**
   * White on a 600 hero (E-F13), or Destructivo inside a failure notice
   * (E-F01c) or for a link that removes something («Quitar factura», E-D21),
   * instead of ink; «plomo» is the plain «Ahora no» of follow-up 377.
   */
  tone?: "destructivo" | "ink" | "onDark" | "onRose" | "plomo";
  /** Off for a moment, while a photo uploads, it keeps its colour (C22c). */
  keepsInk?: boolean;
  /** A › after the words, as «Editar código ›» on a rose card (344p). */
  trailingChevron?: boolean | "flush";
};

// 1.7.0 (344j): a link on Marfil is Rosa profundo; on a rose card, rosa cacao.
const linkTones = {
  destructivo: "destructivo",
  ink: "link",
  onDark: "onRose",
  onRose: "onRose",
  plomo: "ink",
} as const;

/**
 * A standalone link or action, such as «Volver» or «¿Olvidaste tu
 * contraseña?» (344j): `enlace`, Fira Sans SemiBold 14 with no underline, in
 * Rosa profundo, with a 44 pt tap height.
 */
export function TextButton({
  disabled = false,
  disabledReason,
  keepsInk = false,
  label,
  onPress,
  size = "regular",
  style,
  testID,
  textAlign,
  tone = "ink",
  trailingChevron = false,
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
        tone={disabled && !keepsInk ? "ink" : linkTones[tone]}
        variant={
          disabled && !keepsInk ? "boton-chico" : size === "large" ? "boton-contorno" : "enlace"
        }
      >
        {reason ?? label}
      </Text>
      {trailingChevron && !disabled ? (
        <Chevron
          flush={trailingChevron === "flush"}
          size={16}
          tone={tone === "ink" ? "link" : "onRose"}
        />
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.xxs,
    minHeight: 44,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
});
