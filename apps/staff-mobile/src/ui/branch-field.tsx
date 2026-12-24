import { Chevron, colors, Glyph, radii, spacing, surfaces, Text } from "@pilates/mobile-core";
import { type ReactElement, useState } from "react";
import { Pressable, StyleSheet, View, type ViewStyle } from "react-native";

import { FilterChips } from "./filter-chips";

type Branch = { id: string; name: string };

/**
 * «Sucursal Achumani» under a screen title (S07, S13, Horario). With one
 * Branch it is fixed: no chevron, nothing to tap (walkthrough 7). From the
 * second Branch it opens the Branch chips, plus «Todas» when `allLabel` is set.
 * Boards E-D12, E-H02, E-R01: «Sucursal» in `cuerpo` with the name in
 * `titulo-fila`. It is small text, so it always sits inside a card.
 */
export function BranchField({
  allLabel,
  block,
  capsule = false,
  cardInset,
  onSelect,
  options,
  selectedId,
  selectedName,
}: {
  allLabel?: string;
  /** A block of its own, between lines; open, it is options, with no lines (344u). */
  block?: { style: ViewStyle; testID?: string };
  /** On the ground, as Reservar una clase draws it: a white capsule as wide as its words (E-R01). */
  capsule?: boolean;
  /** The side padding of the closed card it sits in, where its open choices fade (344u). */
  cardInset?: number;
  onSelect: (branchId: string) => void;
  options: readonly Branch[];
  selectedId: string;
  selectedName: string;
}) {
  const [open, setOpen] = useState(false);
  const line = (
    <>
      <Glyph color={colors.primary} name="pin" size={16} strokeWidth={1.5} />
      <Text style={[styles.label, options.length > 1 && styles.labelFill]} variant="cuerpo">
        Sucursal <Text variant="titulo-fila">{selectedName}</Text>
      </Text>
    </>
  );
  if (options.length < 2) {
    return (
      <View style={styles.line} testID="branch-field-fixed">
        {line}
      </View>
    );
  }
  const choices = [...(allLabel === undefined ? [] : [{ id: "all", label: allLabel }])].concat(
    options.map((branch) => ({ id: branch.id, label: branch.name })),
  );
  const inBlock = (content: ReactElement) =>
    block === undefined ? (
      content
    ) : (
      <View style={open ? surfaces.controls : [surfaces.card, block.style]} testID={block.testID}>
        {content}
      </View>
    );
  if (capsule && !open) {
    return (
      <Pressable
        accessibilityLabel={`Sucursal: ${selectedName}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: false }}
        onPress={() => setOpen(true)}
        style={[styles.line, styles.capsule]}
        testID="branch-field"
      >
        <Glyph color={colors.text} name="pin" size={16} strokeWidth={1.7} />
        <Text style={styles.label} variant="compacto">
          Sucursal <Text variant="compacto-600">{selectedName}</Text>
        </Text>
        <Chevron direction="down" flush size={16} strokeWidth={1.7} tone="primary" />
      </Pressable>
    );
  }
  // E-D12c, E-D37a: open, the chips take the line's place; a choice closes them.
  if (open) {
    return inBlock(
      <FilterChips
        cardInset={cardInset}
        onSelect={(id) => {
          onSelect(id);
          setOpen(false);
        }}
        options={choices}
        selected={selectedId}
        testID="branch-field-options"
      />,
    );
  }
  return inBlock(
    <Pressable
      accessibilityLabel={`Sucursal: ${selectedName}`}
      accessibilityRole="button"
      accessibilityState={{ expanded: false }}
      onPress={() => setOpen(true)}
      style={[styles.line, styles.choosable]}
      testID="branch-field"
    >
      {line}
      <Chevron flush size={14} strokeWidth={1.5} tone="muted" />
    </Pressable>,
  );
}

const styles = StyleSheet.create({
  capsule: {
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    minHeight: 44,
    paddingHorizontal: 14,
  },
  // E-D12, E-H11: a Branch to choose spans its card, the chevron at the end.
  choosable: { alignSelf: "stretch", minHeight: 44 },
  label: { flexShrink: 1 },
  labelFill: { flex: 1 },
  line: { alignItems: "center", alignSelf: "flex-start", flexDirection: "row", gap: spacing.sm },
});
