import { brand, illustrations, Text } from "@pilates/mobile-core";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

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
      <Svg
        height={circle.size}
        style={[styles.piece, { left: (width - circle.size) / 2, top: circle.top }]}
        testID="invite-circle"
        viewBox="0 0 100 100"
        width={circle.size}
      >
        <Defs>
          {/* The sheet's 200° gradient: from the top right to the foot. */}
          <LinearGradient id="invite" x1="0.72" x2="0.28" y1="-0.1" y2="1.1">
            <Stop offset="0" stopColor={brand.outline} />
            <Stop offset="0.6" stopColor={brand.rosaEmpolvado} />
            <Stop offset="1" stopColor={brand.tint} />
          </LinearGradient>
        </Defs>
        <Circle cx={50} cy={50} fill="url(#invite)" r={50} />
      </Svg>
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
