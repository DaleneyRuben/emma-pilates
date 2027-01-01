import {
  Chevron,
  colors,
  Glyph,
  type GlyphName,
  radii,
  spacing,
  surfaces,
  Text,
  useRemoveAction,
  type RowLine,
  RowLines,
} from "@pilates/mobile-core";
import { type ReactNode } from "react";
import { Pressable, StyleSheet, View, type AccessibilityState } from "react-native";

/**
 * FIX-083: the rows of one list, a soft line between them (follow-up 370). Notificaciones and the Client's file use it.
 */
export function PlainRowGroup({ children, testID }: { children: ReactNode; testID?: string }) {
  return (
    <View style={styles.group} testID={testID}>
      <RowLines testID="row-hairline">{children}</RowLines>
    </View>
  );
}

type PlainRowProps = {
  accessibilityLabel?: string;
  accessibilityState?: AccessibilityState;
  chevron?: "right" | "down" | "up" | "none";
  detail?: string;
  /** A reason or invoice data nothing else shows: it wraps instead of «…» (audit 2-33). */
  detailWhole?: boolean;
  /** The unread mark, by the chevron (E-F06); it also fills the icon's disc. */
  dot?: boolean;
  /** Follow-up 329: a person's disc in the icon's place, as «Confirmado por Paola Mendoza». */
  face?: ReactNode;
  /** Redesign (kit `rows` with `icon`): the row's glyph on a 40 pt rosa 100 disc. */
  icon?: GlyphName;
  indent?: boolean;
  label: string;
  /**
   * Notificaciones (audit SE-06, E-F06): roomier rows, and `compacto-600` for a notice's message (a group label keeps `titulo-fila`).
   */
  notice?: "group" | "message";
  onPress?: () => void;
  testID?: string;
  /** A notice's moment, always on its own line under the detail (R10). */
  time?: string;
  value?: string;
};

/**
 * A row with a label, an optional quiet line under it, an optional value on
 * the right, and a chevron. `dot` draws the unread mark in the screen's one
 * accent; `indent` sets a row inside an opened group.
 */
export function PlainRow({
  accessibilityLabel,
  accessibilityState,
  chevron = "right",
  detail,
  detailWhole = false,
  dot,
  face,
  icon,
  indent = false,
  label,
  notice,
  onPress,
  testID,
  time,
  value,
}: PlainRowProps) {
  const content = (
    <>
      {face}
      {icon === undefined || face !== undefined ? null : (
        // Board E-F06 (audit E24): an unread notice's disc is filled rosa profundo.
        <View style={[styles.disc, dot === true && styles.discUnread]} testID="plain-row-disc">
          <Glyph
            color={dot === true ? colors.onPrimary : colors.text}
            name={icon}
            size={20}
            strokeWidth={1.7}
          />
        </View>
      )}
      <View style={styles.body}>
        <Text variant={notice === "message" ? "compacto-600" : "titulo-fila"}>{label}</Text>
        {/* List row §4: the detail truncates on one line, unless nothing else shows it whole. */}
        {detail === undefined ? null : (
          <Text
            ellipsizeMode="tail"
            numberOfLines={detailWhole ? undefined : 1}
            variant="secundario"
          >
            {detail}
          </Text>
        )}
        {time === undefined ? null : <Text variant="secundario">{time}</Text>}
      </View>
      {value === undefined ? null : (
        <Text testID="plain-row-value" variant="compacto-600">
          {value}
        </Text>
      )}
      {/* Board E-F06 (audit E24): the unread dot sits by the chevron. */}
      {dot === true ? <View style={styles.dot} testID="notification-unread-dot" /> : null}
      {chevron === "none" || onPress === undefined ? null : (
        <Chevron direction={chevron} flush size={16} tone="quiet" />
      )}
    </>
  );
  const rowStyle = [
    styles.row,
    notice !== undefined
      ? styles.rowNotice
      : icon === undefined && face === undefined && styles.rowPlain,
    indent && styles.indent,
  ];
  const a11yLabel = accessibilityLabel ?? [label, value].filter(Boolean).join(", ");
  // Inside a swipe (E-F15) the row screen readers focus offers its «Borrar».
  const removeAction = useRemoveAction();
  if (onPress === undefined) {
    return (
      <View
        {...removeAction}
        accessibilityLabel={a11yLabel}
        accessible
        style={rowStyle}
        testID={testID}
      >
        {content}
      </View>
    );
  }
  return (
    <Pressable
      {...removeAction}
      accessibilityLabel={a11yLabel}
      accessibilityRole="button"
      accessibilityState={accessibilityState}
      onPress={onPress}
      style={({ pressed }) => [rowStyle, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

/**
 * Audit SE-08 (E-F06b): an opened group's notices start under the group label,
 * past the 40 pt notice disc and the gap.
 */
export const rowIndent = 40 + spacing.md;

/** The line starts with the words; a label with its value alone is a fact, with none. */
PlainRow.rowLine = ({
  detail,
  face,
  icon,
  indent = false,
  notice,
  onPress,
}: PlainRowProps): RowLine => {
  const gap = notice === undefined ? spacing.smLg : spacing.md;
  if (indent) return rowIndent;
  if (icon !== undefined || face !== undefined) return 40 + gap;
  return detail === undefined && onPress === undefined ? "fact" : 0;
};

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs },
  dot: {
    backgroundColor: colors.primary,
    borderRadius: radii.pill,
    height: 8,
    width: 8,
  },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  discUnread: { backgroundColor: colors.primary },
  group: { ...surfaces.card, overflow: "hidden" },
  indent: { paddingLeft: rowIndent },
  pressed: { opacity: 0.7 },
  // Audit E14 (kit `row`): the value and chevron sit in the row's middle,
  // not at its first line; only the unread dot stays by the label.
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 56,
    paddingVertical: spacing.sm,
  },
  // Notificaciones (E-F06): 12 around and between.
  rowNotice: { gap: spacing.md, paddingVertical: spacing.md },
  // With no disc or face (E-I17, E-H02): 48 high, 5 over and under two lines.
  rowPlain: { minHeight: 48, paddingVertical: 5 },
});
