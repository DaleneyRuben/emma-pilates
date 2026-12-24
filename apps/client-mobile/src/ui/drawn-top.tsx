import { brand, ScreenFrameContext, ScreenHeader } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, Stop } from "react-native-svg";

/** The pink circle behind the friends («Invita a una amiga», «Elige tu plan»). */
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

/** The back control over a drawing that reaches the screen's top edge. */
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
  circle: { position: "absolute" },
  header: { left: 0, position: "absolute", right: 0, zIndex: 1 },
});
