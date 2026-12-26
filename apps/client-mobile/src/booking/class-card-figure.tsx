import { figureOnRose } from "@pilates/mobile-core";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

// C04 and C05 draw `side.png`, 708 wide with empty edges, at 150 points and 12
// past the card. Our files have no empty edges: these are the drawing's own
// 127 × 88 points there, whole, one point past the card's right end.
const size = { height: 88, right: -1, top: 15, width: 127 };
/** 03T: the panel of an upright tablet draws it at 130 instead of 150. */
const panelSize = { height: 77, right: -2, top: 15, width: 110 };

/** The class drawing at the top right of a rose card (follow-up 375). */
export function ClassCardFigure({
  panel = false,
  source,
  testID,
  underLabel = false,
}: {
  /** Beside Reservar's list on a tablet. */
  panel?: boolean;
  source: number;
  testID: string;
  /** C05m, C05m2: under the label on the right, never across it. */
  underLabel?: boolean;
}) {
  const { height, width } = useWindowDimensions();
  const box = panel && width < height ? panelSize : size;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[styles.figure, box, underLabel && { top: box.top + 32 }]}
      testID={testID}
    >
      <Image
        resizeMode="contain"
        source={source}
        style={[styles.image, figureOnRose]}
        testID={`${testID}-image`}
      />
      <View style={styles.fade} />
    </View>
  );
}

const styles = StyleSheet.create({
  fade: {
    bottom: 0,
    // The card's own Rosa empolvado: rule 13, the drawing fades towards the text.
    experimental_backgroundImage:
      "linear-gradient(to right, rgba(218, 189, 184, 0.8) 0%, rgba(218, 189, 184, 0) 38%)",
    left: 0,
    position: "absolute",
    right: 0,
    top: 0,
  },
  figure: { position: "absolute" },
  image: { height: "100%", width: "100%" },
});
