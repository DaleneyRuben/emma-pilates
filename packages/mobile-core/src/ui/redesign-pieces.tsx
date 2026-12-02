import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Chevron } from "./chevron";
import { StatePill, type StatePillTone } from "./exception-pill";
import { classThumbnail } from "./illustrations";
import { Text } from "./text";
import { colors, rosa, spacing } from "./tokens";

const ringSize = 72;
const ringStroke = 7;
const ringRadius = ringSize / 2 - 5;

/**
 * The plan's progress (redesign, rule 20): a ring that always says what the
 * total is, the figure in `cifra` and «de N» under it.
 */
export function PlanRing({ of, used }: { of: number; used: number }) {
  const circumference = 2 * Math.PI * ringRadius;
  const share = of > 0 ? Math.max(0, Math.min(1, used / of)) : 0;
  const centre = ringSize / 2;
  return (
    <View
      accessibilityLabel={`${used} de ${of}`}
      accessibilityRole="image"
      accessible
      style={styles.ring}
    >
      <Svg height={ringSize} style={styles.ringArc} width={ringSize}>
        <Circle
          cx={centre}
          cy={centre}
          fill="none"
          r={ringRadius}
          stroke={rosa[100]}
          strokeWidth={ringStroke}
          testID="plan-ring-track"
        />
        <Circle
          cx={centre}
          cy={centre}
          fill="none"
          r={ringRadius}
          stroke={rosa[600]}
          strokeDasharray={`${(share * circumference).toFixed(1)} ${circumference.toFixed(1)}`}
          strokeLinecap="round"
          strokeWidth={ringStroke}
          testID="plan-ring-arc"
        />
      </Svg>
      <View style={styles.ringText}>
        <Text variant="cifra">{String(used)}</Text>
        <Text variant="pastilla">{`de ${of}`}</Text>
      </View>
    </View>
  );
}

/** A class type's drawing in a 48 pt disc (rule 16); a type outside the three uses the side stretch. */
export function ClassThumb({ classType }: { classType: string }) {
  const { source, width } = classThumbnail(classType);
  return (
    <View style={styles.thumb} testID="class-thumb">
      <Image
        source={source}
        style={[
          styles.thumbFigure,
          { height: width / 2, marginLeft: -width / 2, marginTop: -width / 4, width },
        ]}
        testID="class-thumb-figure"
      />
    </View>
  );
}

/**
 * A list row (rule 16): an optional leading piece (`ClassThumb`, an avatar),
 * the main fact on top and the detail below, the state as a label on the
 * right, and a chevron when it opens something.
 */
export function ListRow({
  detail,
  lead,
  onPress,
  state,
  stateTone = "outline",
  testID = "list-row",
  title,
}: {
  detail?: string;
  lead?: ReactNode;
  onPress?: () => void;
  state?: string;
  stateTone?: StatePillTone;
  testID?: string;
  title: string;
}) {
  const content = (
    <>
      {lead}
      <View style={styles.texts}>
        <Text variant="titulo-fila">{title}</Text>
        {detail === undefined ? null : <Text variant="secundario">{detail}</Text>}
      </View>
      {state === undefined ? null : <StatePill tone={stateTone}>{state}</StatePill>}
      {onPress === undefined ? null : <Chevron size={16} testID="list-row-chevron" />}
    </>
  );
  if (onPress === undefined) {
    return (
      <View style={styles.row} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { backgroundColor: colors.rowHover },
  ring: { height: ringSize, width: ringSize },
  ringArc: { transform: [{ rotate: "-90deg" }] },
  ringText: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  texts: { flex: 1, gap: 1, minWidth: 0 },
  thumb: {
    backgroundColor: rosa[100],
    borderColor: rosa[200],
    borderRadius: 24,
    borderWidth: 1,
    height: 48,
    overflow: "hidden",
    width: 48,
  },
  thumbFigure: { left: "50%", position: "absolute", resizeMode: "contain", top: "50%" },
});
