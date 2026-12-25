import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Rect, Stop } from "react-native-svg";

import { ScreenFrameContext } from "./screen";
import { ScreenHeader } from "./screen-header";
import { brand } from "./tokens";

/** The pink circle behind the drawing of «Revisa tu correo». */
export function PinkCircle({
  left,
  size,
  testID,
  top,
}: {
  left: number;
  size: number;
  testID: string;
  top: number;
}) {
  return (
    <Svg
      height={size}
      style={[styles.circle, { left, top }]}
      testID={testID}
      viewBox="0 0 100 100"
      width={size}
    >
      <Defs>
        {/* The sheet's 200° gradient: from the top right to the foot. */}
        <LinearGradient id="circle" x1="0.72" x2="0.28" y1="-0.1" y2="1.1">
          <Stop offset="0" stopColor={brand.outline} />
          <Stop offset="0.6" stopColor={brand.rosaEmpolvado} />
          <Stop offset="1" stopColor={brand.tint} />
        </LinearGradient>
      </Defs>
      <Circle cx={50} cy={50} fill="url(#circle)" r={50} />
    </Svg>
  );
}

/** Each arch's gradient (follow-up 373): the guest's is sand, Mi plan's is rose. */
const archColors = { rose: ["#EFE1DD", "#F6EDE7"], sand: ["#E9DFD4", "#F4EDE6"] } as const;

/**
 * The arch of a guest's class and of Mi plan once it ended: round on top,
 * straight at the foot. It cuts what stands inside it.
 */
export function DrawnArch({
  children,
  height,
  left,
  testID,
  tone,
  top,
  width,
}: {
  children: ReactNode;
  height: number;
  left: number;
  testID: string;
  tone: keyof typeof archColors;
  top: number;
  width: number;
}) {
  // CSS's 200° over a box: from its middle, half the way at each side.
  const [x, y] = [-0.342, 0.94];
  const reach = (width * Math.abs(x) + height * y) / 2;
  return (
    <View
      style={[
        styles.arch,
        {
          borderTopLeftRadius: width / 2,
          borderTopRightRadius: width / 2,
          height,
          left,
          top,
          width,
        },
      ]}
      testID={testID}
    >
      <Svg height={height} width={width}>
        <Defs>
          <LinearGradient
            gradientUnits="userSpaceOnUse"
            id="arch"
            x1={width / 2 - x * reach}
            x2={width / 2 + x * reach}
            y1={height / 2 - y * reach}
            y2={height / 2 + y * reach}
          >
            <Stop offset="0" stopColor={archColors[tone][0]} />
            <Stop offset="1" stopColor={archColors[tone][1]} />
          </LinearGradient>
        </Defs>
        <Rect fill="url(#arch)" height={height} width={width} />
      </Svg>
      {children}
    </View>
  );
}

/**
 * The back control over a drawing that reaches the screen's top edge. It is
 * only as wide as its words, or it would take the taps of what is beside it.
 */
export function PlacedHeader({
  backLabel,
  onBack,
  testID,
  top,
}: {
  backLabel: string | undefined;
  onBack: () => void;
  testID: string;
  top: number;
}) {
  return (
    <View style={[styles.header, { top }]} testID={testID}>
      {/* Placed here, so the band must not reach for the screen's edges by itself. */}
      <ScreenFrameContext.Provider value={null}>
        <ScreenHeader backLabel={backLabel} onBack={onBack} />
      </ScreenFrameContext.Provider>
    </View>
  );
}

const styles = StyleSheet.create({
  arch: { overflow: "hidden", position: "absolute" },
  circle: { position: "absolute" },
  header: { left: 0, position: "absolute", zIndex: 1 },
});
