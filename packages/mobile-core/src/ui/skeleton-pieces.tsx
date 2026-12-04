import type { ReactNode } from "react";
import { type DimensionValue, StyleSheet, View, type ViewStyle } from "react-native";

import { Bone } from "./skeleton";
import { radii, spacing, surfaces } from "./tokens";

/**
 * The smaller loading pieces the screen boards compose their own shapes from
 * (`data-c="cargando"`): a section title, a white card, a labelled field, the
 * button and a row with a round disc. Each screen arranges them like its board.
 */

/** A section title's place: 18 tall, a little apart from what is above it. */
export function BoneTitle({ width }: { width: DimensionValue }) {
  return (
    <View style={styles.title} testID="skeleton-title">
      <Bone height={18} width={width} />
    </View>
  );
}

/** A white card holding bones. */
export function BoneCard({
  children,
  style,
  testID = "skeleton-card",
}: {
  children: ReactNode;
  style?: ViewStyle;
  testID?: string;
}) {
  return (
    <View style={[styles.card, style]} testID={testID}>
      {children}
    </View>
  );
}

/** The solid button's place at the end of a form or a detail. */
export function BoneButton() {
  return (
    <View testID="skeleton-button">
      <Bone height={52} radius={radii.button} width="100%" />
    </View>
  );
}

/** A field: its label over the 52-tall box. */
export function BoneField({ labelWidth = 110 }: { labelWidth?: DimensionValue }) {
  return (
    <View style={styles.field} testID="skeleton-field">
      <Bone height={14} width={labelWidth} />
      <Bone height={52} radius={radii.cell} width="100%" />
    </View>
  );
}

/** A round disc beside a column of lines, as `[width, height]` pairs. */
export function BoneDiscRow({
  disc,
  gap = spacing.md,
  lines,
  linesGap = 7,
  style,
}: {
  disc: number;
  gap?: number;
  lines: readonly (readonly [DimensionValue, number])[];
  linesGap?: number;
  style?: ViewStyle;
}) {
  return (
    <View style={[styles.discRow, { gap }, style]} testID="skeleton-disc-row">
      <Bone height={disc} radius={disc / 2} width={disc} />
      <View style={[styles.lines, { gap: linesGap }]}>
        {lines.map(([width, height], index) => (
          <Bone height={height} key={index} width={width} />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  discRow: { alignItems: "center", flexDirection: "row" },
  field: { gap: spacing.sm },
  lines: { flex: 1 },
  title: { marginTop: spacing.smd },
});
