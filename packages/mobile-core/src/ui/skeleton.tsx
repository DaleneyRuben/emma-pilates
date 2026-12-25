import type { ReactNode } from "react";
import { type DimensionValue, StyleSheet, View } from "react-native";

import { RowLines } from "./row-lines";
import { colors, radii, spacing, surfaces } from "./tokens";

/**
 * Loading pieces of the redesign (kit `states.cjs`): #EFE1DD placeholder
 * blocks (344j, row 16) that keep the shape of what is coming, never a lone spinner (rule 26).
 * They are hidden from screen readers; the screen announces its progress.
 */
export function Bone({
  height,
  radius = 8,
  testID,
  width,
}: {
  height: number;
  radius?: number;
  testID?: string;
  width: DimensionValue;
}) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ backgroundColor: colors.skeleton, borderRadius: radius, height, width }}
      testID={testID}
    />
  );
}

/** One row of a list: the round thumbnail, two lines and the state on the right. */
export function BoneRow() {
  return (
    <View style={styles.row} testID="skeleton-row">
      <Bone height={48} radius={24} width={48} />
      <View style={styles.lines}>
        <Bone height={14} width="38%" />
        <Bone height={12} width="62%" />
      </View>
      <Bone height={22} radius={11} width={56} />
    </View>
  );
}

/**
 * The rows of a list, a soft line between them; `row` draws
 * a board's own row instead of the thumbnail row.
 */
export function BoneList({
  inset = 48 + spacing.smLg,
  row,
  rows = 4,
}: {
  /** Where the row's lines start; the thumbnail row's own by default. */
  inset?: number;
  row?: () => ReactNode;
  rows?: number;
}) {
  return (
    <View style={styles.card} testID="skeleton-list">
      <RowLines inset={inset}>
        {Array.from({ length: rows }, (_, index) => (
          <View key={index}>{row === undefined ? <BoneRow /> : row()}</View>
        ))}
      </RowLines>
    </View>
  );
}

/** The main card's place: Rosa empolvado with its eyebrow, title and one line. */
export function BoneMainCard({ height = 170 }: { height?: number }) {
  return (
    <View style={[styles.mainCard, { height }]} testID="skeleton-main-card">
      <Bone height={12} radius={6} width={120} />
      <Bone height={22} width={190} />
      <Bone height={14} radius={7} width={150} />
    </View>
  );
}

/** A form: label and field three times, then the button. */
export function BoneForm() {
  return (
    <View style={styles.stack}>
      {[0, 1, 2].map((index) => (
        <View key={index} style={styles.field} testID="skeleton-field">
          <Bone height={12} width={110} />
          <Bone height={52} radius={radii.cell} width="100%" />
        </View>
      ))}
      <View testID="skeleton-button">
        <Bone height={52} radius={radii.button} width="100%" />
      </View>
    </View>
  );
}

/** A block of key and value facts inside a white card. */
export function BoneFacts({ rows = 3 }: { rows?: number }) {
  return (
    <View style={styles.card} testID="skeleton-facts">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index}>
          <View style={styles.fact}>
            <Bone height={12} width="34%" />
            <Bone height={12} width="22%" />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, overflow: "hidden" },
  fact: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  field: { gap: spacing.smd },
  lines: { flex: 1, gap: 7 },
  mainCard: {
    backgroundColor: colors.emphasis,
    borderRadius: radii.hero,
    gap: spacing.smLg,
    padding: spacing.xlSm,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    paddingVertical: spacing.md,
  },
  stack: { gap: spacing.md },
});
