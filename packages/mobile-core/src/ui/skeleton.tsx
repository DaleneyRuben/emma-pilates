import type { ReactNode } from "react";
import { type DimensionValue, StyleSheet, View } from "react-native";

import { colors, radii, rosa, spacing, surfaces } from "./tokens";

/**
 * Loading pieces of the redesign (kit `states.cjs`): placeholder blocks in
 * Rubor that keep the shape of what is coming, never a lone spinner (rule 26).
 * They are hidden from screen readers; the screen announces its progress.
 */
export function Bone({
  height,
  radius = 8,
  testID,
  tone = "200",
  width,
}: {
  height: number;
  radius?: number;
  testID?: string;
  /** 100 on the Rubor main card, 200 elsewhere. */
  tone?: "100" | "200";
  width: DimensionValue;
}) {
  return (
    <View
      importantForAccessibility="no-hide-descendants"
      style={{ backgroundColor: rosa[tone], borderRadius: radius, height, width }}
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
 * A white card of rows with the system's hairlines between them; `row` draws
 * a board's own row instead of the thumbnail row.
 */
export function BoneList({ row, rows = 4 }: { row?: () => ReactNode; rows?: number }) {
  return (
    <View style={styles.card} testID="skeleton-list">
      {Array.from({ length: rows }, (_, index) => (
        <View key={index}>
          {index > 0 ? <View style={styles.hairline} /> : null}
          {row === undefined ? <BoneRow /> : row()}
        </View>
      ))}
    </View>
  );
}

/** The main card's place: Rubor with its eyebrow, title and one line. */
export function BoneMainCard({ height = 170 }: { height?: number }) {
  return (
    <View style={[styles.mainCard, { height }]} testID="skeleton-main-card">
      <Bone height={12} radius={6} tone="100" width={120} />
      <Bone height={22} tone="100" width={190} />
      <Bone height={14} radius={7} tone="100" width={150} />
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
          {index > 0 ? <View style={styles.hairline} /> : null}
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
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  field: { gap: spacing.smd },
  hairline: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.md },
  lines: { flex: 1, gap: 7 },
  mainCard: {
    backgroundColor: colors.skeleton,
    borderRadius: radii.hero,
    gap: spacing.smLg,
    padding: spacing.xlSm,
  },
  row: { alignItems: "center", flexDirection: "row", gap: spacing.smLg, padding: spacing.md },
  stack: { gap: spacing.md },
});
