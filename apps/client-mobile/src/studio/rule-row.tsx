import { colors, Glyph, type GlyphName, spacing, Text } from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

/** A rule or tip as the 332 boards draw it: a 40 pt disc, a title and, when it adds one, a line. */
export type Rule = {
  icon: GlyphName;
  title: string;
  detail?: string;
  /** Set on the rule a screen adds its own line to (C28's pause). */
  id?: "pause";
};

export function RuleRow({ children, icon, title, detail }: Rule & { children?: ReactNode }) {
  return (
    <View style={styles.row}>
      <View style={styles.disc}>
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      <View style={styles.text}>
        {/* One stop for screen readers; a link under it stays its own. */}
        <View
          accessible
          accessibilityLabel={detail === undefined ? title : `${title}. ${detail}`}
          style={styles.words}
        >
          <Text variant="titulo-regla">{title}</Text>
          {detail === undefined ? null : <Text variant="secundario">{detail}</Text>}
        </View>
        {children}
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
  // The boards' «fila»: gap 10, padding 10/0 (344u), the text from the disc's top.
  row: {
    alignItems: "flex-start",
    flexDirection: "row",
    gap: spacing.smLg,
    paddingVertical: spacing.smLg,
  },
  text: { flex: 1, gap: 2, paddingTop: 2 },
  words: { gap: 2 },
});
