import { type TabletColumnWidth, useInDetailPanel, useIsTablet } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

const columnWidth = 560 satisfies TabletColumnWidth;

/**
 * The header's `tabletWidth` over a `ReviewColumn`, so the title and the way
 * back start where the column does (rule R01); beside a list, none.
 */
export function useColumnWidth(): TabletColumnWidth | undefined {
  return useInDetailPanel() ? undefined : columnWidth;
}

/** A tablet's body in a centred 560 column (D41T, D43T, D44T; rule R02); a phone's fills the screen. */
export function ReviewColumn({ children }: { children: ReactNode }) {
  // Beside its list the body fills the panel.
  const inPanel = useInDetailPanel();
  const tablet = useIsTablet() && !inPanel;
  return (
    <View style={[styles.column, tablet && styles.tablet]} testID="review-column">
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  column: { alignSelf: "center", flex: 1, width: "100%" },
  tablet: { maxWidth: columnWidth },
});
