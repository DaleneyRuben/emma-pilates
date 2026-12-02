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
 * home, its line icon and pill on top, the figure, then what it counts. A
 * count is `cifra-grande`, an amount `cifra`. The whole tile opens its list.
 */
export function HomeTile({
  figure,
  icon,
  label,
  large = false,
  onPress,
  pill,
  testID,
}: {
  figure: string;
  icon: GlyphName;
  label: string;
  /** A bare count reads big; an amount reads in `cifra`. */
  large?: boolean;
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
        {/* Redesign E-D01: the line icon on a 40 pt rosa 100 disc. */}
        <View style={styles.disc} testID="home-tile-disc">
          <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
        </View>
        <ExceptionPill testID={testID === undefined ? undefined : `${testID}-pill`}>
          {pill}
        </ExceptionPill>
      </View>
      <Text numberOfLines={1} style={styles.figure} variant={large ? "cifra-grande" : "cifra"}>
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
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  figure: { marginTop: spacing.xs },
  pressed: { opacity: 0.85 },
  tile: {
    ...surfaces.card,
    flex: 1,
    gap: spacing.smd,
    minWidth: 0,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
});
