import { Children, Fragment, isValidElement, type ReactNode } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { Chevron } from "./chevron";
import { Glyph, type GlyphName } from "./glyph";
import { Text } from "./text";
import { colors, spacing, surfaces } from "./tokens";

export type IconRowProps = {
  /** A quiet chevron at the end, for a row that opens something. */
  chevron?: boolean;
  /** E-D14 («Qué va a pasar»): the glyph in a 40 pt rosa 100 disc. */
  disc?: boolean;
  icon: GlyphName;
  label: string;
  /** Makes the whole row one button. */
  onPress?: () => void;
  testID?: string;
  /** «error» for «Cerrar sesión», the Error last row (follow-up 256 § 2): the
   * same ink and weight, without a chevron; its words say what it does. */
  tone?: "default" | "error";
  /** A shorter row with no padding of its own (C14: 40; 14T: 44). */
  height?: number;
  /** A `compacto` value on the right, such as «Activadas». */
  value?: string;
};

/**
 * A fact as a row instead of a paragraph (follow-up 225 §3): an 18 pt line
 * glyph alone (FIX-089), or in a disc where a board draws one (`disc`), the label in `titulo-fila`, an
 * optional `compacto` value and chevron (follow-up 285). Put rows in an
 * `IconRowGroup`.
 */
export function IconRow({
  chevron = false,
  disc = false,
  height,
  icon,
  label,
  onPress,
  testID,
  tone = "default",
  value,
}: IconRowProps) {
  const error = tone === "error";
  const content = (
    <>
      {disc ? (
        <View style={styles.disc} testID="icon-row-disc">
          <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.5} />
        </View>
      ) : (
        <Glyph color={colors.text} name={icon} size={18} strokeWidth={1.5} />
      )}
      <Text style={[styles.label, value === undefined && styles.labelAlone]} variant="titulo-fila">
        {label}
      </Text>
      {value === undefined ? null : (
        <Text style={styles.value} variant="compacto">
          {value}
        </Text>
      )}
      {chevron && !error ? <Chevron flush size={16} strokeWidth={1.5} tone="muted" /> : null}
    </>
  );
  if (onPress === undefined) {
    return (
      <View
        style={[styles.row, height !== undefined && { minHeight: height, paddingVertical: 0 }]}
        testID={testID}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={value === undefined ? label : `${label}, ${value}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

/** Rows on a Crema card with an Arcilla outline and Rubor dividers (FIX-089). */
export function IconRowGroup({
  children,
  style,
  testID,
}: {
  children: ReactNode;
  /** Kept for callers: every group is plain since FIX-089. */
  plain?: boolean;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[styles.group, style]} testID={testID}>
      {rows.map((row, index) => (
        <Fragment key={row.key ?? index}>
          {index === 0 ? null : <View style={styles.hairline} testID="icon-row-hairline" />}
          {row}
        </Fragment>
      ))}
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
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  // The label keeps its width; a long value wraps under itself instead.
  label: { flexGrow: 1, flexShrink: 0 },
  // Without a value the label is the row's note: it wraps instead of running off.
  labelAlone: { flexShrink: 1 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  value: { flexShrink: 1, textAlign: "right" },
});
