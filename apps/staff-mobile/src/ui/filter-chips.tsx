import { CardStrip, cardStripFade, Chip, spacing, useChosenInView } from "@pilates/mobile-core";
import { ScrollView, StyleSheet, View } from "react-native";

export type FilterOption = { id: string; label: string };

/**
 * The class-type filter (S07, S13) as palette B chips (FIX-089): the chosen
 * one Rosa profundo, the others Crema with an Arcilla outline. The strip keeps
 * its height under a long list (`flexShrink: 0`, walkthrough 18) and keeps the
 * chosen one whole in view.
 */
export function FilterChips({
  cardInset,
  edgeToEdge = false,
  label,
  onSelect,
  options,
  role,
  roomy = false,
  selected,
  testID,
  wrap = false,
}: {
  /** The side padding of the closed card the strip sits in, where it fades (344u). */
  cardInset?: number;
  /** The strip slides to the screen's sides, so the next chip shows past the margin. */
  edgeToEdge?: boolean;
  /** What the row chooses, for a screen reader. */
  label?: string;
  onSelect: (id: string) => void;
  options: readonly FilterOption[];
  /** «tab» when the chips change the list on screen. */
  role?: "tab";
  /** 12 between the chips, where they stand alone over the classes (E-R01). */
  roomy?: boolean;
  selected: string;
  testID?: string;
  /** The chips go on to a second line instead of a strip that slides (E-I10). */
  wrap?: boolean;
}) {
  // In a closed card the next chip shows past the fade.
  const { onChipLayout, strip } = useChosenInView(
    selected,
    cardInset === undefined ? undefined : cardStripFade,
  );
  const chips = options.map((option) => (
    <Chip
      key={option.id}
      label={option.label}
      onLayout={onChipLayout(option.id)}
      onPress={() => onSelect(option.id)}
      role={role}
      selected={option.id === selected}
    />
  ));
  if (cardInset !== undefined) {
    return (
      <CardStrip {...strip} contentContainerStyle={styles.chips} inset={cardInset} testID={testID}>
        {chips}
      </CardStrip>
    );
  }
  if (wrap) {
    return (
      <View accessibilityLabel={label} style={[styles.chips, styles.wrapped]} testID={testID}>
        {chips}
      </View>
    );
  }
  return (
    <ScrollView
      {...strip}
      accessibilityLabel={label}
      accessibilityRole={role === "tab" ? "tablist" : undefined}
      horizontal
      contentContainerStyle={[
        styles.chips,
        roomy && styles.roomy,
        edgeToEdge && styles.edgeContent,
      ]}
      showsHorizontalScrollIndicator={false}
      style={[styles.strip, edgeToEdge && styles.edge]}
      testID={testID}
    >
      {chips}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  // The chips' hit slop reaches past the strip's edge.
  chips: { gap: spacing.sm, paddingVertical: 3 },
  edge: { marginHorizontal: -spacing.lg },
  edgeContent: { paddingHorizontal: spacing.lg },
  roomy: { gap: spacing.md },
  wrapped: { flexDirection: "row", flexWrap: "wrap" },
  strip: { flexGrow: 0, flexShrink: 0 },
});
