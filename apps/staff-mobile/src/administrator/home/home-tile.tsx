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
 * E-D01 (owner, 2026-11-28, «Mosaico»): one white tile of the Administrator's
 * home, its line icon and pill on top, the figure, then what it counts. Every
 * figure is `cifra`, counts and amounts alike (audit SC-09). The whole tile opens its list.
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
  pill: string;
  testID?: string;
}) {
  return (
    <Pressable
      accessibilityLabel={`${label}, ${figure}, ${pill}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.tile, pressed && styles.pressed]}
      testID={testID}
    >
      <View style={styles.top}>
        {/* Audit SC-12 (E-D01): the line icon on a 36 pt rosa 100 disc. */}
        <View style={styles.disc} testID="home-tile-disc">
          <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.7} />
        </View>
        <ExceptionPill testID={testID === undefined ? undefined : `${testID}-pill`}>
          {pill}
        </ExceptionPill>
      </View>
      <Text numberOfLines={1} style={styles.figure} testID="home-tile-figure" variant="cifra">
        {figure}
      </Text>
      <Text numberOfLines={1} variant="titulo-fila">
        {label}
      </Text>
    </Pressable>
  );
}

/** A tile with nothing pending (not drawn on E-D01). */
export const allClearPill = "Al día";

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.hairline,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  figure: { marginTop: spacing.xs },
  pressed: { opacity: 0.85 },
  tile: {
    ...surfaces.card,
    flex: 1,
    gap: spacing.xs,
    minWidth: 0,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.md,
  },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
});
