import type { ReactNode } from "react";
import { Image, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Circle } from "react-native-svg";

import { Chevron } from "./chevron";
import { StatePill, type StatePillTone } from "./exception-pill";
import { classThumbnail } from "./illustrations";
import { Text } from "./text";
import { colors, spacing, surfaces } from "./tokens";

const ringSize = 72;
const ringStroke = 7;
const ringRadius = ringSize / 2 - 5;

/**
 * The plan's progress (redesign, rule 20): a ring that always says what the
 * total is, the figure in `cifra` and «de N» under it, fixed in size like
 * the ring (follow-up 285's rule for words on a fixed disc).
 */
export function PlanRing({
  left,
  of,
  onRose = false,
}: {
  left: number;
  of: number;
  /** On a rose card the arc and the words are cacao, with no disc (344o #3). */
  onRose?: boolean;
}) {
  const tone = onRose ? "onRose" : "ink";
  const circumference = 2 * Math.PI * ringRadius;
  const share = of > 0 ? Math.max(0, Math.min(1, left / of)) : 0;
  const centre = ringSize / 2;
  return (
    <View
      accessibilityLabel={`${left} de ${of}`}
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
          stroke={colors.secondaryTint}
          strokeWidth={ringStroke}
          testID="plan-ring-track"
        />
        <Circle
          cx={centre}
          cy={centre}
          fill="none"
          r={ringRadius}
          stroke={onRose ? colors.onEmphasis : colors.primary}
          strokeDasharray={`${(share * circumference).toFixed(1)} ${circumference.toFixed(1)}`}
          strokeLinecap="round"
          strokeWidth={ringStroke}
          testID="plan-ring-arc"
        />
      </Svg>
      {/* Audit row 38: the ring keeps its size, so its words do too; at the
          largest text size «21 de 24» would touch the stroke. */}
      <View style={styles.ringText}>
        <Text allowFontScaling={false} tone={tone} variant="cifra">
          {String(left)}
        </Text>
        <Text allowFontScaling={false} tone={tone} variant="pastilla">
          {`de ${of}`}
        </Text>
      </View>
    </View>
  );
}

/** A class type's drawing in a 48 pt disc (rule 16); a type outside the three uses the side stretch. */
export function ClassThumb({
  classType,
  muted = false,
}: {
  classType: string;
  /** Item 11: a class she missed, at 45 % and greyed. */
  muted?: boolean;
}) {
  const { height, source, width } = classThumbnail(classType);
  return (
    <View style={[styles.thumb, muted && styles.thumbMuted]} testID="class-thumb">
      <Image
        source={source}
        style={[
          styles.thumbFigure,
          { height, marginLeft: -width / 2, marginTop: -height / 2, width },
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
  rowStyle,
  state,
  stateTone = "outline",
  testID = "list-row",
  title,
}: {
  detail?: string;
  lead?: ReactNode;
  onPress?: () => void;
  rowStyle?: StyleProp<ViewStyle>;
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
      {onPress === undefined ? null : <Chevron flush size={16} testID="list-row-chevron" />}
    </>
  );
  if (onPress === undefined) {
    return (
      <View style={[styles.row, rowStyle]} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, rowStyle, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

/**
 * A plan's card (redesign C02, C18; rule 20): the ring with what is left of
 * how many, an optional eyebrow («Plan actual»), the plan's name, its lines,
 * a state label under them and a chevron; the whole card opens the plan.
 */
export function PlanRingCard({
  accessibilityLabel,
  eyebrow,
  left,
  lines,
  name,
  of,
  onPress,
  state,
  stateTone = "solid",
  testID = "plan-ring-card",
}: {
  accessibilityLabel: string;
  eyebrow?: string;
  left: number;
  lines: readonly string[];
  name: string;
  of: number;
  onPress: () => void;
  state?: string;
  stateTone?: StatePillTone;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.planCard, pressed && styles.planPressed]}
      testID={testID}
    >
      <PlanRing left={left} of={of} />
      <View style={styles.planBody}>
        {eyebrow === undefined ? null : <Text variant="etiqueta">{eyebrow}</Text>}
        <Text variant="titulo-fila">{name}</Text>
        {lines.map((line) => (
          <Text key={line} variant="secundario">
            {line}
          </Text>
        ))}
        {state === undefined ? null : (
          <StatePill style={styles.planState} tone={stateTone}>
            {state}
          </StatePill>
        )}
      </View>
      <Chevron size={18} strokeWidth={1.7} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  planBody: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  planCard: {
    ...surfaces.outlined,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.mdLg,
    minHeight: 72,
    padding: spacing.mdLg,
  },
  planPressed: { opacity: 0.7 },
  planState: { marginTop: 5 },
  pressed: { backgroundColor: colors.rowHover },
  ring: { height: ringSize, width: ringSize },
  ringArc: { transform: [{ rotate: "-90deg" }] },
  ringText: { ...StyleSheet.absoluteFill, alignItems: "center", justifyContent: "center" },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.smLg,
  },
  texts: { flex: 1, gap: 1, minWidth: 0 },
  thumbMuted: { filter: [{ grayscale: 0.6 }], opacity: 0.45 },
  thumb: {
    backgroundColor: colors.secondaryTint,
    borderColor: colors.borderSoft,
    borderRadius: 24,
    borderWidth: 1,
    height: 48,
    overflow: "hidden",
    width: 48,
  },
  thumbFigure: { left: "50%", position: "absolute", resizeMode: "contain", top: "50%" },
});
