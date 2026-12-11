import { Pressable, type StyleProp, StyleSheet } from "react-native";

import { Glyph } from "./glyph";
import { SheetTitle } from "./sheet-title";
import type { TextLayoutStyle } from "./text";

/** Rosa profundo at 70 %, the X of every sheet (design principles §2). */
export const sheetCloseColor = "rgba(147,97,93,0.7)";

/**
 * The sheet's small X (boards `cerrar-hoja`): a 20 pt cross in a 44 pt
 * target, 6 pt from the top and 8 pt from the right of the sheet, announced
 * as «Cerrar». It stays disabled while the sheet's request runs.
 */
export function SheetClose({
  disabled = false,
  onPress,
  testID,
}: {
  disabled?: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel="Cerrar"
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={0}
      onPress={onPress}
      style={styles.close}
      testID={testID}
    >
      <Glyph color={sheetCloseColor} name="cross" size={20} strokeWidth={1.8} />
    </Pressable>
  );
}

/**
 * The title of the sheet's title row, the serif `titulo-bloque` with 40 pt
 * of room on its right so it never runs under the X. `centred` keeps the
 * same room on both sides (the lead-disc sheets).
 */
export function SheetHeading({
  centred = false,
  children,
  style,
  testID,
}: {
  centred?: boolean;
  children: string;
  style?: StyleProp<TextLayoutStyle>;
  testID?: string;
}) {
  return (
    <SheetTitle style={[centred ? styles.centred : styles.heading, style]} testID={testID}>
      {children}
    </SheetTitle>
  );
}

const styles = StyleSheet.create({
  centred: { paddingHorizontal: 40, textAlign: "center" },
  close: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    position: "absolute",
    right: 8,
    top: 6,
    width: 44,
  },
  heading: { paddingRight: 40 },
});
