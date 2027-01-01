import { Chevron, colors, Glyph, radii, spacing, Text } from "@pilates/mobile-core";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { FilterChips } from "./filter-chips";

type Branch = { id: string; name: string };

/**
 * «Sucursal Centro ⌄», the one button that chooses a Branch (R14): a white
 * capsule as wide as its words, on the ground or in a card. With one Branch
 * it is fixed: no chevron, nothing to tap (walkthrough 7). From the second it
 * opens the Branch chips, plus «Todas» when `allLabel` is set.
 */
export function BranchField({
  allLabel,
  cardInset,
  onSelect,
  options,
  selectedId,
  selectedName,
}: {
  allLabel?: string;
  /** The side padding of the closed card it sits in, where its open choices fade (344u). */
  cardInset?: number;
  onSelect: (branchId: string) => void;
  options: readonly Branch[];
  selectedId: string;
  selectedName: string;
}) {
  const [open, setOpen] = useState(false);
  const words = (
    <>
      <Glyph color={colors.text} name="pin" size={16} strokeWidth={1.7} />
      <Text style={styles.label} variant="compacto">
        Sucursal <Text variant="compacto-600">{selectedName}</Text>
      </Text>
    </>
  );
  if (options.length < 2) {
    return (
      <View style={styles.line} testID="branch-field-fixed">
        {words}
      </View>
    );
  }
  const choices = [...(allLabel === undefined ? [] : [{ id: "all", label: allLabel }])].concat(
    options.map((branch) => ({ id: branch.id, label: branch.name })),
  );
  // E-D12c, E-D37a: open, the chips take the line's place; a choice closes them.
  if (open) {
    return (
      <FilterChips
        cardInset={cardInset}
        onSelect={(id) => {
          onSelect(id);
          setOpen(false);
        }}
        options={choices}
        selected={selectedId}
        testID="branch-field-options"
      />
    );
  }
  return (
    <Pressable
      accessibilityLabel={`Sucursal: ${selectedName}`}
      accessibilityRole="button"
      accessibilityState={{ expanded: false }}
      onPress={() => setOpen(true)}
      style={[styles.line, styles.capsule]}
      testID="branch-field"
    >
      {words}
      <Chevron direction="down" flush size={16} tone="primary" />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  capsule: {
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  label: { flexShrink: 1 },
  line: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: spacing.sm },
});
