import { colors, Glyph, type GlyphName, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** A rule or tip as the 332 boards draw it: a 40 pt disc, a title and, when it adds one, a line. */
export type Rule = { icon: GlyphName; title: string; detail?: string };

export function RuleRow({ icon, title, detail }: Rule) {
  return (
    <View
      accessible
      accessibilityLabel={detail === undefined ? title : `${title}. ${detail}`}
      style={styles.row}
    >
      <View style={styles.disc}>
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      <View style={styles.text}>
        <Text variant="titulo-fila">{title}</Text>
        {detail === undefined ? null : <Text variant="secundario">{detail}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  // The boards' «fila»: gap 10, padding 10/12, the text from the disc's top.
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.smLg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  text: { flex: 1, gap: 2, paddingTop: 2 },
});
