import { illustrations, Text } from "@pilates/mobile-core";
import { Image, StyleSheet, View } from "react-native";

import type { InviteLayout } from "./invite-layout";

/** The gift box behind the back control. */
export function InviteDrawing({ layout }: { layout: InviteLayout }) {
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <Image
        source={illustrations.giftBox}
        style={[styles.piece, layout.figure]}
        testID="invite-figure"
      />
    </View>
  );
}

const title = ["Gana una clase", "por cada amiga"] as const;

/** What she wins and when, under the drawing. */
export function InviteTitle({ layout }: { layout: InviteLayout }) {
  return (
    <View
      style={{
        gap: layout.gaps.subtitle,
        marginBottom: layout.gaps.code,
        paddingTop: layout.figureFoot + layout.gaps.title,
      }}
    >
      <Text
        accessibilityLabel={title.join(" ")}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.2}
        style={styles.centered}
        variant={layout.title}
      >
        {title.join(layout.oneLineTitle ? " " : "\n")}
      </Text>
      <Text style={styles.centered} variant="cuerpo">
        Cuando compre su primer plan.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  piece: { position: "absolute" },
});
