import {
  colors,
  ExceptionPill,
  Glyph,
  type GlyphName,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * One closed tile of the Coordinator's Inicio (E-K06; stat card §6): its line
 * icon on a 36 pt rosa 100 disc and an optional tag on top, the figure in
 * `cifra` (audit SC-09) and what it counts. Tiles in a row share one height.
 * The whole tile opens its list. The Administrator's has its own `HomeBox` (8D).
 */
export function HomeTile({
  figure,
  icon,
  label,
  onPress,
  pill,
  testID,
}: {
  figure: string;
  icon: GlyphName;
  label: string;
  onPress: () => void;
  /** The tag on top, such as «Por aprobar». */
  pill?: string;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={[label, figure, pill].filter(Boolean).join(", ")}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.top}>
        <View style={styles.disc} testID="home-tile-disc">
          <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
        </View>
        {pill === undefined ? null : (
          <ExceptionPill testID={testID === undefined ? undefined : `${testID}-pill`}>
            {pill}
          </ExceptionPill>
        )}
      </View>
      <Text numberOfLines={1} style={styles.figure} testID="home-tile-figure" variant="cifra">
        {figure}
      </Text>
      {/* Tester Android A3 (E-D01): the label wraps, never «Días libres por aprob…». */}
      <Text style={styles.label} textBreakStrategy="balanced" variant="compacto-600">
        {label}
      </Text>
    </Pressable>
  );
}

/** What a tile shows while its count is unknown: still loading, or its read failed. */
export const unknownFigure = "—";

/** A tile's count, or the dash while it is unknown. */
export const countFigure = (count: number | undefined): string =>
  count === undefined ? unknownFigure : String(count);

/** Nothing pending, on the Administrator's Inicio. */
export const allClearPill = "Al día";

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  figure: { marginTop: spacing.md },
  label: { marginTop: spacing.xs },
  pressed: { opacity: 0.85 },
  tile: {
    // 344q (owner, 2026-12-19): a closed outlined card like the plan card, never a flat row.
    ...surfaces.outlined,
    flex: 1,
    gap: spacing.xxs,
    // Stat card (§6): the tiles of a row share one height (E-D01: 148).
    minHeight: 148,
    minWidth: 0,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.lg,
  },
  top: {
    alignItems: "flex-start",
    flexDirection: "row",
    // A tag too wide for a narrow phone, or for large type, goes under the disc.
    flexWrap: "wrap",
    gap: spacing.smd,
    justifyContent: "space-between",
  },
});
