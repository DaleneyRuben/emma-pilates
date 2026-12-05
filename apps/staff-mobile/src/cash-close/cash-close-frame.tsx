import { FormScrollView, spacing, useFootScroll } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { bodyScroll } from "../ui/card-pieces";

/**
 * Cerrar caja's body under its fixed band (E-S04 to E-S08): the cards scroll
 * and the buttons end the content (redesign, rule 27), with no white panel at
 * the foot. `root` is kept for callers: the Caja tab and the administrator's
 * pushed screen now lay out the same way.
 */
export function CashCloseFrame({
  children,
  footer,
}: {
  children: ReactNode;
  footer?: ReactNode;
  root?: boolean;
}) {
  // The clip under the band reaches the foot under the floating bar, not the
  // form inside it, which the clip would cut there.
  const foot = useFootScroll({ contentContainerStyle: bodyScroll.content, style: bodyScroll.clip });
  return (
    <View style={foot.style}>
      <FormScrollView contentContainerStyle={foot.contentContainerStyle} footScroll={false}>
        {children}
        {footer === undefined ? null : (
          <View style={styles.end} testID="cash-close-actions">
            {footer}
          </View>
        )}
      </FormScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  end: { gap: spacing.sm, marginTop: spacing.xs },
});
