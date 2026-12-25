import { colors, SectionTitle, spacing, surfaces, Text } from "@pilates/mobile-core";
import { Fragment } from "react";
import { StyleSheet, View } from "react-native";

/** Label and value rows between lines, such as C12's «Detalles». */
export function DetailRows({
  rows,
  title,
}: {
  rows: readonly (readonly [string, string])[];
  title: string;
}) {
  return (
    <View>
      <SectionTitle>{title}</SectionTitle>
      <View style={styles.group} testID={`detail-rows-${title}`}>
        {rows.map(([label, value], index) => (
          <Fragment key={label}>
            {index === 0 ? null : <View style={styles.hairline} />}
            <View style={styles.row}>
              <Text style={styles.label} variant="compacto">
                {label}
              </Text>
              <Text style={styles.value} variant="compacto-600">
                {value}
              </Text>
            </View>
          </Fragment>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  // Tester item 4: the short key keeps its width; the value takes the rest,
  // so a date («jue 10 dic») is never squeezed out of its month on Android.
  label: { flexShrink: 0 },
  // Redesign kit `facts`: key in compacto, value in compacto-600, flush with the lines (344s).
  row: {
    alignItems: "baseline",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  value: { flex: 1, textAlign: "right" },
});
