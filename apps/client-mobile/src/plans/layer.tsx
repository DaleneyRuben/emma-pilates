import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { layerColors, type LayerTone } from "./layer-tones";
import type { PlanLayout } from "./plan-layout";

/** How much of a layer the next one covers. */
export const layerOverlap = (layout: Pick<PlanLayout, "tablet">) => (layout.tablet ? 36 : 28);

const layerRadius = (layout: Pick<PlanLayout, "tablet">) => (layout.tablet ? 40 : 32);

/** The layer's own look; `style` holds its paddings where they are not a Plan's. */
export function layerStyle(layout: PlanLayout, tone: LayerTone): ViewStyle {
  const { margin, tablet } = layout;
  const radius = layerRadius(layout);
  return {
    // The last one has `GroundFade` in its place.
    backgroundColor: tone === "ground" ? undefined : layerColors[tone],
    borderTopLeftRadius: radius,
    borderTopRightRadius: radius,
    marginTop: -layerOverlap(layout),
    minHeight: tablet ? 150 : 114,
    paddingBottom: tablet ? 56 : 42,
    paddingHorizontal: margin,
    paddingTop: tablet ? 20 : 14,
  };
}

/**
 * One layer of the pile (follow-up 357): round on top, over the end of the one
 * before it. Tapped, its words fade and its arrow moves on; its colour stays,
 * or the layer behind would show through.
 */
export function TappableLayer({
  accessibilityLabel,
  children,
  layout,
  onPress,
  style,
  testID,
  tone,
}: {
  /** Without one, a screen reader reads its words. */
  accessibilityLabel?: string;
  children: (pressed: boolean) => ReactNode;
  layout: PlanLayout;
  onPress: () => void;
  style?: ViewStyle;
  testID: string;
  tone: LayerTone;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={[layerStyle(layout, tone), style]}
      testID={testID}
    >
      {({ pressed }) => (
        <>
          {tone === "ground" ? <GroundFade layout={layout} /> : null}
          {children(pressed)}
        </>
      )}
    </Pressable>
  );
}

/** The last layer's Marfil: whole over the end of the layer before it, and then
 * fading, so that the ground's sand blob shows at the foot. */
function GroundFade({ layout }: { layout: PlanLayout }) {
  const radius = layerRadius(layout);
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID="layer-ground-fade">
      <View style={[styles.solid, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]} />
      <Svg height={40} preserveAspectRatio="none" viewBox="0 0 1 1" width="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={layerColors.ground} stopOpacity={1} />
            <Stop offset="1" stopColor={layerColors.ground} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect fill="url(#fade)" height={1} width={1} />
      </Svg>
    </View>
  );
}

/** The block right under the drawing, over its last points, before the first layer. */
export function LayerHead({ children, layout }: { children: ReactNode; layout: PlanLayout }) {
  return (
    <View
      style={[
        styles.head,
        {
          paddingBottom: layerOverlap(layout) + (layout.tablet ? 18 : 14),
          paddingHorizontal: layout.margin,
        },
      ]}
      testID="plans-head"
    >
      {children}
    </View>
  );
}

/** The last layer is shorter than a Plan's. */
export const lastLayerStyle = (layout: Pick<PlanLayout, "tablet">): ViewStyle =>
  layout.tablet ? styles.lastTablet : styles.last;

/** What ends the pile on the ground's own colour, holding `children` or nothing. */
export function LastLayer({
  children,
  layout,
  testID,
}: {
  children?: ReactNode;
  layout: PlanLayout;
  testID?: string;
}) {
  return (
    <View style={[layerStyle(layout, "ground"), lastLayerStyle(layout)]} testID={testID}>
      <GroundFade layout={layout} />
      {children}
    </View>
  );
}

/** The arrow's place in a layer: the middle of what the next one leaves in sight. */
export function arrowPlace(layout: PlanLayout): ViewStyle {
  return {
    bottom: layerOverlap(layout),
    justifyContent: "center",
    position: "absolute",
    right: layout.tablet ? 28 : layout.narrow ? 12 : 20,
    top: 0,
  };
}

const styles = StyleSheet.create({
  last: { minHeight: 84, paddingBottom: 12, paddingTop: 20 },
  lastTablet: { minHeight: 100, paddingBottom: 12, paddingTop: 28 },
  head: { paddingTop: 12 },
  solid: { backgroundColor: layerColors.ground, height: 34 },
});
