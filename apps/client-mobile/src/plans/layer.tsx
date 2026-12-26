import { brand } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { LayerFade } from "../ui/layer-fade";
import { layerColors, type LayerTone } from "./layer-tones";
import type { PlanLayout } from "./plan-layout";

/** What a layer takes from the page it stands on. */
export type LayerRoom = Pick<PlanLayout, "margin" | "tablet">;

/** How much of a layer the next one covers. */
export const layerOverlap = (layout: Pick<PlanLayout, "tablet">) => (layout.tablet ? 36 : 28);

const layerRadius = (layout: Pick<PlanLayout, "tablet">) => (layout.tablet ? 40 : 32);

/** A gradient's first colour stands under it, in the same rounded shape. */
function solidColor(tone: LayerTone) {
  const color = layerColors[tone];
  if (tone === "ground") return undefined;
  return typeof color === "string" ? color : color[0];
}

/** The layer's own look; `style` holds its paddings where they are not a Plan's. */
export function layerStyle(layout: LayerRoom, tone: LayerTone): ViewStyle {
  const { margin, tablet } = layout;
  const radius = layerRadius(layout);
  return {
    // The last one has `GroundFade` in its place, a gradient its `LayerGround`.
    backgroundColor: solidColor(tone),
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
          <LayerGround layout={layout} tone={tone} />
          {children(pressed)}
        </>
      )}
    </Pressable>
  );
}

/** What a layer draws behind its words: a gradient, the ground's fade or nothing. */
export function LayerGround({ layout, tone }: { layout: LayerRoom; tone: LayerTone }) {
  const color = layerColors[tone];
  if (tone === "ground") return <GroundFade layout={layout} />;
  if (typeof color === "string") return null;
  const radius = layerRadius(layout);
  return (
    <View
      pointerEvents="none"
      style={[styles.ground, { borderTopLeftRadius: radius, borderTopRightRadius: radius }]}
      testID="layer-gradient"
    >
      {/* CSS's 100° over the sheet's 390 × 117 layer, stretched to this one. */}
      <Svg height="100%" preserveAspectRatio="none" viewBox="0 0 390 117" width="100%">
        <Defs>
          <LinearGradient
            gradientUnits="userSpaceOnUse"
            id="layer"
            x1={-4}
            x2={394}
            y1={23}
            y2={94}
          >
            <Stop offset="0" stopColor={color[0]} />
            <Stop offset="1" stopColor={color[1]} />
          </LinearGradient>
        </Defs>
        <Rect fill="url(#layer)" height={117} width={390} />
      </Svg>
    </View>
  );
}

function GroundFade({ layout }: { layout: LayerRoom }) {
  return <LayerFade radius={layerRadius(layout)} testID="layer-ground-fade" />;
}

/** The sheet that comes over the drawing, up to the first layer. */
export function LayerHead({ children, layout }: { children: ReactNode; layout: PlanLayout }) {
  return (
    <View
      style={[
        styles.head,
        {
          borderTopLeftRadius: layerRadius(layout),
          borderTopRightRadius: layerRadius(layout),
          paddingBottom: layerOverlap(layout) + (layout.tablet ? 22 : 18),
          paddingHorizontal: layout.margin,
        },
      ]}
      testID="plans-head"
    >
      {children}
    </View>
  );
}

/** A white layer alone down to the screen's foot: a failure here, and all of «Invita a una amiga». */
export function WhiteLayer({
  children,
  layout,
  style,
  testID,
}: {
  children: ReactNode;
  layout: Pick<PlanLayout, "tablet">;
  style: ViewStyle;
  testID: string;
}) {
  const radius = layerRadius(layout);
  return (
    <View
      style={[styles.white, { borderTopLeftRadius: radius, borderTopRightRadius: radius }, style]}
      testID={testID}
    >
      {children}
    </View>
  );
}

/** The offer's sheet alone, where there is no layer: a failure. */
export function WholeSheet({ children, layout }: { children: ReactNode; layout: PlanLayout }) {
  return (
    <WhiteLayer
      layout={layout}
      style={{ minHeight: layout.sheetHeight, paddingHorizontal: layout.margin, paddingTop: 12 }}
      testID="plans-sheet"
    >
      {children}
    </WhiteLayer>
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
  layout: LayerRoom;
  testID?: string;
}) {
  return (
    <View style={[layerStyle(layout, "ground"), lastLayerStyle(layout)]} testID={testID}>
      <GroundFade layout={layout} />
      {children}
    </View>
  );
}

/** The arrow's place in a layer: the middle of what the next one leaves in sight, lower under a badge. */
export function arrowPlace(layout: PlanLayout, badged = false): ViewStyle {
  return {
    bottom: layerOverlap(layout),
    justifyContent: "center",
    position: "absolute",
    right: layout.tablet ? 28 : layout.narrow ? 12 : 20,
    top: badged ? 18 : 0,
  };
}

const styles = StyleSheet.create({
  last: { minHeight: 84, paddingBottom: 12, paddingTop: 20 },
  lastTablet: { minHeight: 100, paddingBottom: 12, paddingTop: 28 },
  ground: { ...StyleSheet.absoluteFill, overflow: "hidden" },
  // The first layer covers 6 pt more of it than of another layer.
  head: { backgroundColor: brand.white, marginBottom: -6, paddingTop: 22 },
  white: { backgroundColor: brand.white },
});
