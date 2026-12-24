import { Image, StyleSheet, View } from "react-native";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

import { illustrationAspect, illustrations } from "./illustrations";
import { useIsTablet } from "./tablet-layout";
import { brand } from "./tokens";

/** `bare` is the plain Marfil, with no blob («Elige tu plan»). `foot` keeps only the blob at the foot, under a screen that draws its own top. */
export type GroundDecoration = "bare" | "foot" | "none" | "plank" | "rama";

/**
 * The 1.7.0 ground (344j): Marfil with a Rosa empolvado blob top right and an
 * Arena blob bottom left, larger than before. Older note: rosa 50 with a soft Rubor blob in
 * the top-right and the bottom-left corners, kept away from small text
 * (rule 7), and a drawing top right. It fills its parent behind the content.
 */
export function Ground({ decoration = "rama" }: { decoration?: GroundDecoration }) {
  const tablet = useIsTablet();
  const scale = tablet ? 1.3 : 1;
  if (decoration === "bare") return null;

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
            <Stop offset="0" stopColor={brand.rosaEmpolvado} stopOpacity={0.95} />
            <Stop offset="0.72" stopColor={brand.rosaEmpolvado} stopOpacity={0} />
          </RadialGradient>
          <RadialGradient cx="50%" cy="50%" id="bottom" rx="50%" ry="50%">
            <Stop offset="0" stopColor={brand.arena} stopOpacity={0.7} />
            <Stop offset="0.7" stopColor={brand.arena} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        {decoration === "foot" ? null : (
          <Ellipse cx={100} cy={0} fill="url(#top)" rx={74} ry={24} testID="ground-top-blob" />
        )}
        <Ellipse cx={0} cy={100} fill="url(#bottom)" rx={84} ry={26} />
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
            // Open question 19: the branch in the palette's outline #C8A09D.
            { tintColor: brand.outline },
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
