import { useContext } from "react";
import { Animated, Image, StyleSheet, useWindowDimensions, View } from "react-native";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";
import Svg, { Defs, Ellipse, RadialGradient, Stop } from "react-native-svg";

import { illustrationAspect, illustrations } from "./illustrations";
import { useIsTablet, useWideScreen } from "./tablet-layout";
import { brand } from "./tokens";

/** Perfil's plank at its full size, and how far it stands from the top edge. */
const plankWidth = 128;
const plankTop = 12;
/** Under the top safe area, where Perfil's title ends and her name starts. */
const underTitle = 64;
/** Her name's line: under it, a long line of data reaches the plank (STB-023). */
const nameLine = 25;
/** On the Client's tablet, «Tu plan» under the title: the first row starts after it. */
const firstRowTop = 46;

export type GroundDecoration = "none" | "plank" | "rama";

/** The branch's width, and how far it stands from the top and the right edges. */
export type GroundBranch = { right: number; top: number; width: number };

/**
 * A phone's title and text beside the branch end before it (iPhone test of
 * 1.7.0): it covers the 51 points at the right edge, 16 of them the page's
 * margin, and 8 stay free.
 */
export const clearOfBranch = { paddingRight: 43 } as const;

/**
 * The branch at a phone's top right, 1.3 times larger on a tablet. It ends
 * beside the title, before the list (rule R04, owner 2027-01-01).
 */
const cornerBranch: GroundBranch = { right: -11, top: 26, width: 62 };

/**
 * The 1.7.0 ground (344j): Marfil with a Rosa empolvado blob top right and an
 * Arena blob bottom left, larger than before. Older note: rosa 50 with a soft Rubor blob in
 * the top-right and the bottom-left corners, kept away from small text
 * (rule 7), and a drawing top right. It fills its parent behind the content.
 * `branch` moves the branch where a screen's own drawing needs the room
 * (follow-ups 357 and 358).
 */
export function Ground({
  branch,
  decoration = "rama",
  scrollY,
}: {
  branch?: GroundBranch;
  decoration?: GroundDecoration;
  /** The screen's scroll, for a plank that moves up with the list (CLI-039). */
  scrollY?: Animated.Value;
}) {
  const tablet = useIsTablet();
  const narrow = useWindowDimensions().width < 360;
  const scale = tablet ? 1.3 : 1;
  const insetTop = useContext(SafeAreaInsetsContext)?.top ?? 0;
  // CLI-039, STB-023: on a phone, smaller where it would reach the words beside
  // it: her name on a narrow one, the line under her name on the others.
  // On the Client's tablet, smaller where it would reach the first row's arrow.
  const wide = useWideScreen();
  const plankRoom = insetTop + underTitle + (wide ? firstRowTop : narrow ? 0 : nameLine);
  const plankScale =
    tablet && !wide
      ? scale
      : Math.min(scale, plankRoom / (plankTop + plankWidth / illustrationAspect.plank));
  const { right, top, width } = branch ?? {
    right: cornerBranch.right * scale,
    top: cornerBranch.top * scale,
    width: cornerBranch.width * scale,
  };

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
        <Ellipse cx={100} cy={0} fill="url(#top)" rx={74} ry={24} testID="ground-top-blob" />
        <Ellipse cx={0} cy={100} fill="url(#bottom)" rx={84} ry={26} />
      </Svg>
      {decoration === "rama" ? (
        <Image
          source={illustrations.rama}
          style={[
            styles.decoration,
            { height: width / illustrationAspect.rama, right, top, width },
            // Open question 19: the branch in the palette's outline #C8A09D.
            { tintColor: brand.outline },
          ]}
          testID="ground-decoration-rama"
        />
      ) : null}
      {decoration === "plank" ? (
        <Animated.Image
          source={illustrations.plank}
          style={[
            styles.decoration,
            styles.faint,
            {
              height: (plankWidth * plankScale) / illustrationAspect.plank,
              right: -34 * plankScale,
              top: plankTop * plankScale,
              // Never `transform: undefined`: Animated hands it on as null, and React Native throws.
              ...(scrollY === undefined
                ? null
                : { transform: [{ translateY: Animated.multiply(scrollY, -1) }] }),
              width: plankWidth * plankScale,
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
