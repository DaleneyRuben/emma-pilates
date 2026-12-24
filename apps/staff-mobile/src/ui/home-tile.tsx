import {
  colors,
  ExceptionPill,
  Glyph,
  type GlyphName,
  spacing,
  type StatePillTone,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

/**
 * One closed tile of an Inicio (E-D01 «Mosaico», E-K06; stat card §6): its line
 * icon on a 36 pt rosa 100 disc and an optional tag on top, the figure in
 * `cifra` (counts and amounts alike, audit SC-09), what it counts, and an
 * optional sub-line («Esperado», «Contado · 2 sucursales»). Tiles in a row
 * share one height. The whole tile opens its list. The administrator's and
 * the coordinator's Inicio share it.
 */
export function HomeTile({
  figure,
  icon,
  label,
  onPress,
  pill,
  pillTone,
  sub,
  testID,
}: {
  figure: string;
  icon: GlyphName;
  label: string;
  onPress: () => void;
  /** The tag on top, such as «2 por pagar», «Sin cerrar» or «Al día». */
  pill?: string;
  /** The tag's tone; E-D01f's cash difference is solid Destructivo. */
  pillTone?: StatePillTone;
  /** A quiet line under the label, such as «Esperado». */
  sub?: string;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={[label, figure, pill, sub].filter(Boolean).join(", ")}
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
          <ExceptionPill
            testID={testID === undefined ? undefined : `${testID}-pill`}
            tone={pillTone}
          >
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
      {sub === undefined ? null : (
        <Text numberOfLines={1} variant="pestana">
          {sub}
        </Text>
      )}
    </Pressable>
  );
}

/** What a tile shows while its count is unknown: still loading, or its read failed. */
export const unknownFigure = "—";

/** A tile's count, or the dash while it is unknown. */
export const countFigure = (count: number | undefined): string =>
  count === undefined ? unknownFigure : String(count);

/** A tile with nothing pending (not drawn on E-D01). */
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
    gap: spacing.smd,
    justifyContent: "space-between",
  },
});
