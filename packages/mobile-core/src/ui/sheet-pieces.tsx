import { StyleSheet, View } from "react-native";

import { rosa } from "./tokens";

/** Every board's sheet grabber (audit CD-17): 40×4, rosa 300, radius 2, centred. */
export function SheetGrabber() {
  return <View style={styles.grabber} testID="sheet-grabber" />;
}

const styles = StyleSheet.create({
  grabber: {
    alignSelf: "center",
    backgroundColor: rosa[300],
    borderRadius: 2,
    height: 4,
    width: 40,
  },
});
