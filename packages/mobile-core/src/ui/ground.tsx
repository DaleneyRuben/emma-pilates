import { Image, StyleSheet, View } from "react-native";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

import { illustrationAspect, illustrations } from "./illustrations";
import { useIsTablet } from "./tablet-layout";
import { rosa } from "./tokens";

export type GroundDecoration = "none" | "plank" | "rama";

/**
 * The redesign's ground (kit `shell.cjs`): rosa 50 with a soft Rubor blob in
 * the top-right and the bottom-left corners, kept away from small text
 * (rule 7), and a drawing top right. It fills its parent behind the content.
 */
export function Ground({ decoration = "rama" }: { decoration?: GroundDecoration }) {
  const tablet = useIsTablet();
  const scale = tablet ? 1.3 : 1;

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {/* A 100 × 100 box stretched to the screen: each blob's radii follow the width and the height, as the kit's ellipses do. */}
      <Svg
        height="100%"
        preserveAspectRatio="none"
        testID="ground-blobs"
        viewBox="0 0 100 100"
        width="100%"
      >
        <Defs>
          <RadialGradient cx="50%" cy="50%" id="top" rx="50%" ry="50%">
            <Stop offset="0" stopColor={rosa[200]} stopOpacity={0.95} />
            <Stop offset="0.72" stopColor={rosa[200]} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient cx="50%" cy="50%" id="bottom" rx="50%" ry="50%">
            <Stop offset="0" stopColor={rosa[200]} stopOpacity={0.7} />
            <Stop offset="0.7" stopColor={rosa[200]} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Ellipse cx={100} cy={0} fill="url(#top)" rx={62} ry={20} />
        <Ellipse cx={0} cy={100} fill="url(#bottom)" rx={70} ry={22} />
      </Svg>
      {decoration === "rama" ? (
        <Image
          source={illustrations.rama}
          style={[
            styles.decoration,
            {
              height: (112 * scale) / illustrationAspect.rama,
              right: -20 * scale,
              top: 30 * scale,
              width: 112 * scale,
            },
          ]}
          testID="ground-decoration-rama"
        />
      ) : null}
      {decoration === "plank" ? (
        <Image
          source={illustrations.plank}
          style={[
            styles.decoration,
            styles.faint,
            {
              height: (128 * scale) / illustrationAspect.plank,
              right: -34 * scale,
              top: 12 * scale,
              width: 128 * scale,
            },
          ]}
          testID="ground-decoration-plank"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  decoration: { opacity: 0.9, position: "absolute" },
  faint: { opacity: 0.45 },
});
