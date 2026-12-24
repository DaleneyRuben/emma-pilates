import { illustrations, Text } from "@pilates/mobile-core";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

import { PinkCircle } from "../ui/drawn-top";
import type { InviteLayout } from "./invite-layout";

/** The pink circle and the two friends, behind the back control. */
export function InviteDrawing({ layout }: { layout: InviteLayout }) {
  const { width } = useWindowDimensions();
  const { circle, friends } = layout;
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={StyleSheet.absoluteFill}
    >
      <PinkCircle
        left={(width - circle.size) / 2}
        size={circle.size}
        testID="invite-circle"
        top={circle.top}
      />
      <Image
        source={illustrations.friends}
        style={[
          styles.piece,
          {
            height: friends.height,
            left: (width - friends.width) / 2,
            top: friends.top,
            width: friends.width,
          },
        ]}
        testID="invite-friends"
      />
    </View>
  );
}

const title = ["Gana una clase", "por cada amiga"] as const;

/** What she wins and when, under the friends. */
export function InviteTitle({ layout }: { layout: InviteLayout }) {
  return (
    <View
      style={{
        gap: layout.gaps.subtitle,
        marginBottom: layout.gaps.code,
        paddingTop: layout.friends.top + layout.friends.height + layout.gaps.title,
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
      <Text
        style={styles.centered}
        variant={layout.column === undefined ? "cuerpo-grande" : "cuerpo-18"}
      >
        Cuando compre su primer plan.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  piece: { position: "absolute" },
});
