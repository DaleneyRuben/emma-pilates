import { colors, Text, useWideScreen } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import type { MiPlanRing } from "./mi-plan-case";

/** The ring's stroke over its diameter. */
const strokeShare = 0.074;

/** Mi plan's ring (follow-up 361): 208 pt, 176 on a 320 pt phone, 290 on a tablet. */
export function useRingSize(): number {
  const { width } = useWindowDimensions();
  const wide = useWideScreen();
  return wide ? 290 : width < 360 ? 176 : 208;
}

/**
 * How much of the stroke is drawn: with nine tenths or more left its round
 * ends would meet, so it stops one stroke short; whole, it closes.
 */
export function ringArc(left: number, of: number, length: number, stroke: number): number {
  if (left <= 0 || of <= 0) return 0;
  const share = Math.min(1, left / of);
  if (share === 1) return length;
  return Math.max(1, length * share - (share > 0.9 ? stroke : 0));
}

/** The track and its arc, with `children` in the middle. */
export function RingFrame({
  children,
  left = 0,
  of = 1,
}: {
  children: ReactNode;
  left?: number;
  of?: number;
}) {
  const wide = useWideScreen();
  const size = useRingSize();
  const stroke = Math.round(size * strokeShare);
  const radius = (size - stroke) / 2;
  const length = 2 * Math.PI * radius;
  const arc = ringArc(left, of, length, stroke);
  const circle = { cx: size / 2, cy: size / 2, fill: "none", r: radius, strokeWidth: stroke };
  return (
    <View style={[styles.ring, wide && styles.ringWide, { height: size, width: size }]}>
      <Svg height={size} style={styles.turned} width={size}>
        <Circle {...circle} stroke={colors.secondaryTint} testID="plan-ring-track" />
        {arc === 0 ? null : (
          <Circle
            {...circle}
            stroke={colors.primary}
            strokeDasharray={arc === length ? undefined : `${arc.toFixed(1)} ${length.toFixed(1)}`}
            strokeLinecap="round"
            testID="plan-ring-arc"
          />
        )}
      </Svg>
      <View style={styles.middle}>{children}</View>
    </View>
  );
}

/** What she has left, or the day of a guest's class. It never grows, so its words barely do. */
export function MiPlanRingView({ ring }: { ring: MiPlanRing }) {
  const wide = useWideScreen();
  // CLI-060: inside the 176 pt ring a second line of words would reach the stroke.
  const grown = useRingSize() < 208 ? 1 : 1.12;
  const { day, left, of, words } = ring;
  const said = wide ? "titulo-fila" : "titulo-fila";
  const label =
    day === undefined
      ? of === 1
        ? `${left} ${words}`
        : `${left} ${words} de ${of}`
      : `${day.weekday} ${day.number}, ${day.hour}`;
  return (
    <View accessibilityLabel={label} accessibilityRole="image" accessible testID="mi-plan-ring">
      <RingFrame left={left} of={of}>
        {day === undefined ? null : (
          <Text maxFontSizeMultiplier={grown} variant={said}>
            {day.weekday}
          </Text>
        )}
        <Text maxFontSizeMultiplier={1} variant={wide ? "anillo-tableta" : "anillo"}>
          {day === undefined ? String(left) : day.number}
        </Text>
        <Text maxFontSizeMultiplier={grown} style={styles.words} variant={said}>
          {day === undefined ? words : day.hour}
        </Text>
        {day !== undefined || words === "clase gratis" ? null : (
          <Text maxFontSizeMultiplier={grown} variant={wide ? "cuerpo" : "compacto"}>
            {`de ${of}`}
          </Text>
        )}
      </RingFrame>
    </View>
  );
}

const styles = StyleSheet.create({
  middle: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    gap: 1,
    justifyContent: "center",
  },
  ring: { alignSelf: "center", marginBottom: 14, marginTop: 12 },
  ringWide: { marginBottom: 20, marginTop: 22 },
  // Two lines before they reach the stroke.
  words: { maxWidth: "70%", textAlign: "center" },
  turned: { transform: [{ rotate: "-90deg" }] },
});
