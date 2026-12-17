import { spacing, useFootScroll } from "@pilates/mobile-core";
import { useEffect, useState, type ReactNode } from "react";
import { Keyboard, StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";
import { ClippedFormScrollView } from "../ui/foot-column";

/**
 * Cerrar caja's body under its fixed band (E-S04 to E-S08): the cards scroll
 * and the buttons end the content (redesign, rule 27), with no white panel at
 * the foot. `root` is kept for callers: the Caja tab and the administrator's
 * pushed screen now lay out the same way.
 */
export function CashCloseFrame({
  children,
  footer,
  keyboardOffset,
  revealEnd = false,
  revealEndFrom = null,
}: {
  children: ReactNode;
  footer?: ReactNode;
  /** AFT-018: the band's bottom, where the keyboard's avoidance measures from. */
  keyboardOffset?: number;
  /** AFT-018: while she types, the buttons and the hint scroll above the keyboard. */
  revealEnd?: boolean;
  /**
   * E-S05kTH: the top of the field she types in. The end scrolls above the
   * keyboard only when everything from there down fits over it; on a
   * landscape iPad it does not, and the field stays in view instead.
   */
  revealEndFrom?: number | null;
  root?: boolean;
}) {
  const keyboardTop = useKeyboardTop();
  const [actionsBottom, setActionsBottom] = useState<number | null>(null);
  const endPadding = StyleSheet.flatten(
    useFootScroll({ contentContainerStyle: bodyScroll.content }).contentContainerStyle,
  )?.paddingBottom;
  const fits =
    revealEndFrom !== null &&
    keyboardTop !== null &&
    keyboardOffset !== undefined &&
    actionsBottom !== null &&
    actionsBottom + (typeof endPadding === "number" ? endPadding : 0) - revealEndFrom <=
      keyboardTop - keyboardOffset;
  return (
    <ClippedFormScrollView
      keyboardDismissMode="on-drag"
      keyboardVerticalOffset={keyboardOffset}
      revealEndWithKeyboard={revealEnd || fits}
      testID="cash-close"
    >
      {children}
      {footer === undefined ? null : (
        <View
          onLayout={(event) => {
            const { height, y } = event.nativeEvent.layout;
            setActionsBottom(y + height);
          }}
          style={styles.end}
          testID="cash-close-actions"
        >
          {footer}
        </View>
      )}
    </ClippedFormScrollView>
  );
}

/** Where the keyboard's top edge last was on the screen, once it has shown. */
function useKeyboardTop(): number | null {
  const [top, setTop] = useState<number | null>(null);
  useEffect(() => {
    const listeners = (["keyboardDidShow", "keyboardDidChangeFrame"] as const).map((name) =>
      Keyboard.addListener(name, (event) => setTop(event.endCoordinates.screenY)),
    );
    return () => listeners.forEach((listener) => listener.remove());
  }, []);
  return top;
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm, marginTop: spacing.xs },
});
