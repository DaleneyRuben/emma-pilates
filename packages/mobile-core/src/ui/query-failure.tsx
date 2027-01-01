import { StyleSheet, View } from "react-native";

import { Glyph } from "./glyph";
import { PrimaryButton } from "./primary-button";
import { Text } from "./text";
import { tabletButtonWidth } from "./tablet-layout";
import { colors, shadows, spacing, surfaces } from "./tokens";

type QueryFailureProps = {
  label: string;
  onRetry: () => void;
  /**
   * `screen` (the default) fills the space under the header; `card` is a
   * section's failure, its button as wide as the section; `flush` stands on the ground
   * with no lines or padding, its button as wide as the cards (C13a3, 344s);
   * `inCard` sits bare inside another card (C13k3). All three use the soft disc.
   */
  variant?: "card" | "flush" | "inCard" | "screen";
};

/**
 * A screen's load failure (redesign, kit `states.cjs` error, rule 25): on the
 * ground at the top of the space under the header, the alert on a white disc,
 * what happened in `cuerpo`, centred, the glyph and the words in Destructivo
 * (design principles §7b), and «Reintentar» as the solid button
 * every screen board draws (the kit sample's outline loses to them).
 */
export function QueryFailure({ label, onRetry, variant = "screen" }: QueryFailureProps) {
  const screen = variant === "screen";
  const block = (
    <View
      style={
        screen
          ? styles.block
          : [
              styles.sectionBlock,
              variant === "card" && styles.card,
              variant === "inCard" && styles.inCard,
            ]
      }
      testID="query-failure"
    >
      <View style={screen ? styles.disc : styles.softDisc} testID="query-failure-disc">
        <Glyph color={colors.destructivo} name="alert" size={screen ? 30 : 26} strokeWidth={1.7} />
      </View>
      <Text accessibilityRole="alert" style={styles.label} tone="destructivo" variant="cuerpo">
        {label}
      </Text>
      <View style={screen ? styles.action : styles.sectionAction}>
        <PrimaryButton label="Reintentar" onPress={onRetry} />
      </View>
    </View>
  );
  return screen ? <View style={styles.area}>{block}</View> : block;
}

const styles = StyleSheet.create({
  action: {
    alignSelf: "center",
    marginTop: spacing.sm,
    maxWidth: tabletButtonWidth,
    width: "100%",
  },
  // From its content's own height: `flex: 1` starts at 0, and in a tablet's
  // column Android then left the sentence without room.
  area: { flexGrow: 1 },
  block: {
    alignItems: "center",
    gap: spacing.smLg,
    paddingVertical: spacing.xl,
  },
  disc: {
    ...shadows.card,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 32,
    height: 64,
    justifyContent: "center",
    width: 64,
  },
  card: surfaces.controls,
  inCard: { paddingBottom: 2, paddingTop: 6 },
  label: { textAlign: "center" },
  sectionAction: { alignSelf: "center", maxWidth: tabletButtonWidth, width: "100%" },
  sectionBlock: { alignItems: "center", gap: spacing.md },
  softDisc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderColor: colors.borderSoft,
    borderRadius: 28,
    borderWidth: 1,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
});
