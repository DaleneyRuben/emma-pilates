import { brand } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";

/** The last layer's Marfil: whole over the end of the layer before it, and then
 * fading, so that the ground's sand blob shows at the foot. */
export function LayerFade({
  fade = 40,
  radius,
  solid = 34,
  testID,
}: {
  /** How long it takes to fade, from `solid` down. */
  fade?: number;
  radius: number;
  /** How much of it stays whole: what it covers of the layer before. */
  solid?: number;
  testID: string;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} testID={testID}>
      <View
        style={[
          styles.solid,
          { borderTopLeftRadius: radius, borderTopRightRadius: radius, height: solid },
        ]}
      />
      <Svg height={fade} preserveAspectRatio="none" viewBox="0 0 1 1" width="100%">
        <Defs>
          <LinearGradient id="fade" x1="0" x2="0" y1="0" y2="1">
            <Stop offset="0" stopColor={brand.marfil} stopOpacity={1} />
            <Stop offset="1" stopColor={brand.marfil} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect fill="url(#fade)" height={1} width={1} />
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  solid: { backgroundColor: brand.marfil },
});
