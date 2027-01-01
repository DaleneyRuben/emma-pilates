import { formatMoney } from "@pilates/api-contracts";
import { Chevron, colors, radii, spacing, Text } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import type { PayGroup, PayGroupKey } from "./pay-groups";

/**
 * E2 B (E-M06): the proportions bar, then one block with a row per
 * concept, its dot, count and sum; tapping a row opens that concept by day.
 * E-M06: no hint under them.
 */
export function PayGroupRows({
  groups,
  lead = null,
  onOpen,
  selectedKey = null,
}: {
  groups: PayGroup[];
  /** E-M12 (owner, round 4): what stands between the bar and the rows. */
  lead?: ReactNode;
  onOpen: (key: PayGroupKey) => void;
  /** E-M07T: the concept open beside the statement, filled in rosa profundo. */
  selectedKey?: PayGroupKey | null;
}) {
  const whole = groups.reduce((total, group) => total + Math.max(group.centavos, 0), 0);
  return (
    <View style={styles.section}>
      {whole <= 0 ? null : (
        <View style={styles.bar} testID="pay-proportions">
          {groups.map((group) =>
            group.centavos <= 0 ? null : (
              <View key={group.key} style={{ backgroundColor: group.fill, flex: group.centavos }} />
            ),
          )}
        </View>
      )}
      {lead}
      <RowCard inset={8 + spacing.md}>
        {groups.map((group) => {
          const selected = group.key === selectedKey;
          const ink = selected ? "onDark" : "ink";
          return (
            <Pressable
              accessibilityLabel={[group.label, group.note, formatMoney(group.centavos)]
                .filter((part) => part !== null)
                .join(", ")}
              accessibilityRole="button"
              accessibilityState={selected ? { selected } : undefined}
              key={group.key}
              onPress={() => onOpen(group.key)}
              style={({ pressed }) => [
                styles.row,
                pressed && styles.pressed,
                selected && styles.selected,
              ]}
              testID="pay-group-row"
            >
              <View
                style={[styles.dot, { backgroundColor: group.fill }, selected && styles.ringedDot]}
                testID="pay-group-dot"
              />
              <View style={styles.body}>
                <Text tone={ink} variant="titulo-fila">
                  {group.label}
                </Text>
                {group.note === null ? null : (
                  <Text tone={ink} variant="secundario">
                    {group.note}
                  </Text>
                )}
              </View>
              <Text tone={ink} variant="valor">
                {formatMoney(group.centavos)}
              </Text>
              {selected ? null : <Chevron flush size={16} tone="muted" />}
            </Pressable>
          );
        })}
      </RowCard>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { borderRadius: radii.pill, flexDirection: "row", gap: 2, height: 8, overflow: "hidden" },
  body: { flex: 1, gap: 2 },
  dot: { borderRadius: 4, height: 8, width: 8 },
  pressed: { backgroundColor: colors.surfaceSubtle },
  // On the rosa profundo row a white ring keeps a rosa profundo dot visible.
  ringedDot: { borderColor: colors.white, borderWidth: 1.5 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  section: { gap: spacing.smLg },
  // Filled, the row keeps its words 16 pt inside.
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
});
