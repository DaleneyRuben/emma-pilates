import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Text } from "./text";
import { colors, spacing } from "./tokens";

/** solid: needs attention («1 lugar», «3 sin leer») · outline: a neutral state · onRose: on a rose card, plain cacao words with no box (owner decision 344n) · white: on a chosen Rosa profundo row · danger: something ended · destructivo: solid Destructivo for a figure that is wrong (E-D01f «Faltan Bs 20») · soft: a tag with a rosa 200 rule (follow-up 331 «En pausa», «Regularización», «Anulada»; on rosa 100, as the 1.7.0 boards). */
export type StatePillTone =
  "danger" | "destructivo" | "outline" | "onRose" | "soft" | "solid" | "white";

const grounds: Record<Exclude<StatePillTone, "onRose">, ViewStyle> = {
  danger: { backgroundColor: colors.card, borderColor: colors.destructivo },
  destructivo: { backgroundColor: colors.destructivo, borderColor: colors.destructivo },
  outline: { backgroundColor: colors.card, borderColor: colors.border },
  soft: { backgroundColor: colors.secondaryTint, borderColor: colors.borderSoft },
  solid: { backgroundColor: colors.primary, borderColor: colors.primary },
  white: { backgroundColor: colors.card, borderColor: colors.card },
};

/**
 * A state said as a label on the right of a row (redesign, rules 17 and 18):
 * a small rounded rectangle in `pastilla`, never the pill shape of a filter or
 * a button, so it does not look tappable.
 */
export function StatePill({
  children,
  style,
  testID = "exception-pill",
  tone = "outline",
  wrap = false,
}: {
  children: string;
  /** A row that centres its children passes `alignSelf: "center"`. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
  tone?: StatePillTone;
  /** A long tag under a row's text wraps rather than cutting its words (tester, final recheck). */
  wrap?: boolean;
}) {
  if (tone === "onRose") {
    return (
      <View style={[styles.plain, style]} testID={testID}>
        <Text tone="onRose" variant="etiqueta">
          {children}
        </Text>
      </View>
    );
  }
  const ink =
    tone === "solid" || tone === "destructivo"
      ? "onDark"
      : tone === "danger"
        ? "destructivo"
        : "ink";
  return (
    <View
      style={[styles.pill, grounds[tone], wrap ? styles.wrap : undefined, style]}
      testID={testID}
    >
      <Text
        numberOfLines={wrap ? undefined : 1}
        style={wrap ? styles.wrapText : undefined}
        tone={ink}
        variant="pastilla"
      >
        {children}
      </Text>
    </View>
  );
}

/** The earlier name of `StatePill`, kept for its callers. */
export const ExceptionPill = StatePill;

const styles = StyleSheet.create({
  pill: {
    alignItems: "center",
    alignSelf: "flex-start",
    borderRadius: 8,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "center",
    minHeight: 24,
    paddingHorizontal: spacing.sm,
  },
  // Never squeezed by a long name beside it: large text broke «ACTIVO» (audit 5-06).
  // On its own line a long one wraps inside the card (UI audit, STB-046).
  plain: {
    alignSelf: "flex-start",
    flexShrink: 0,
    justifyContent: "center",
    maxWidth: "100%",
    minHeight: 24,
  },
  wrap: { flexShrink: 1, paddingVertical: 2 },
  wrapText: { flexShrink: 1 },
});
