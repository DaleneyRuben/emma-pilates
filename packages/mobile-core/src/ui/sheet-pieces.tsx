import { StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { colors, rosa } from "./tokens";

/** Every board's sheet grabber (audit CD-17): 40×4, rosa 300, radius 2, centred. */
export function SheetGrabber() {
  return <View style={styles.grabber} testID="sheet-grabber" />;
}

/**
 * The lead disc above a centred sheet title (C01b8, C01q, CP, E-A11): a 56 pt
 * rosa 100 disc without a rule around a 28 pt line glyph.
 */
export function SheetLeadDisc({ icon, testID }: { icon: GlyphName; testID?: string }) {
  return (
    <View style={styles.disc} testID={testID}>
      <Glyph color={colors.text} name={icon} size={28} strokeWidth={1.7} />
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: rosa[100],
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  grabber: {
    alignSelf: "center",
    backgroundColor: rosa[300],
    borderRadius: 2,
    height: 4,
    width: 40,
  },
});
