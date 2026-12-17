import { spacing } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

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
}: {
  children: ReactNode;
  footer?: ReactNode;
  /** AFT-018: the band's bottom, where the keyboard's avoidance measures from. */
  keyboardOffset?: number;
  /** AFT-018: while she types, the buttons and the hint scroll above the keyboard. */
  revealEnd?: boolean;
  root?: boolean;
}) {
  return (
    <ClippedFormScrollView
      keyboardDismissMode="on-drag"
      keyboardVerticalOffset={keyboardOffset}
      revealEndWithKeyboard={revealEnd}
      testID="cash-close"
    >
      {children}
      {footer === undefined ? null : (
        <View style={styles.end} testID="cash-close-actions">
          {footer}
        </View>
      )}
    </ClippedFormScrollView>
  );
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm, marginTop: spacing.xs },
});
