import { StyleSheet, View } from "react-native";

import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, spacing } from "./tokens";

/** Every board's sheet grabber (design principles §6): 36×5, rosa 300, radius 3, centred. */
export function SheetGrabber() {
  return <View style={styles.grabber} testID="sheet-grabber" />;
}

/**
 * The lead disc above a centred sheet title (C01b8, CP, E-A11): a 56 pt
 * rosa 100 disc without a rule around a 28 pt line glyph.
 */
export function SheetLeadDisc({ icon, testID }: { icon: GlyphName; testID?: string }) {
  return (
    <View style={styles.disc} testID={testID}>
      <Glyph color={colors.text} name={icon} size={28} strokeWidth={1.7} />
    </View>
  );
}

/**
 * One fact of a confirmation sheet (kit `fact`), on the sheet and never in a
 * card: the icon on a rosa 100 disc beside the line and its note. `regular`
 * is a 40 pt disc and a `titulo-fila` line (C05c, E-N02; 16 as every effect list, UI audit); `small` a 36 pt disc and
 * a cuerpo line (E-D24); `large` a 44 pt disc and a cuerpo line (C05w).
 */
export function SheetFact({
  icon,
  note,
  size = "regular",
  text,
}: {
  icon: GlyphName;
  note?: string;
  size?: "large" | "regular" | "small";
  text: string;
}) {
  const small = size === "small";
  return (
    <View style={styles.fact} testID="sheet-fact">
      <View
        style={[
          styles.factDisc,
          small && styles.factDiscSmall,
          size === "large" && styles.factDiscLarge,
        ]}
        testID="sheet-fact-disc"
      >
        <Glyph color={colors.text} name={icon} size={small ? 18 : 20} strokeWidth={1.7} />
      </View>
      <View style={styles.factTexts}>
        <Text variant={size === "regular" ? "titulo-fila" : "cuerpo"}>{text}</Text>
        {note === undefined ? null : <Text variant="secundario">{note}</Text>}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  disc: {
    alignItems: "center",
    alignSelf: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 28,
    height: 56,
    justifyContent: "center",
    width: 56,
  },
  fact: { alignItems: "center", flexDirection: "row", gap: spacing.md, minHeight: 44 },
  factDisc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  factDiscLarge: { borderRadius: 22, height: 44, width: 44 },
  factDiscSmall: { borderRadius: 18, height: 36, width: 36 },
  factTexts: { flex: 1, gap: 1, minWidth: 0 },
  grabber: {
    alignSelf: "center",
    backgroundColor: colors.handle,
    borderRadius: 3,
    height: 5,
    width: 36,
  },
});
