import {
  Chevron,
  colors,
  Glyph,
  type GlyphName,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Children, Fragment, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { dayMonth, type MovedNextPlan } from "./freeze-window";

/** A row that only says something, such as her next Plan: no arrow. */
export function InfoRow({ icon, note, text }: { icon: GlyphName; note?: string; text: string }) {
  return (
    <View style={styles.row}>
      <IconDisc icon={icon} />
      <View style={styles.rowBody}>
        <Text variant="titulo-fila">{text}</Text>
        {note === undefined ? null : <Text variant="secundario">{note}</Text>}
      </View>
    </View>
  );
}

/** Follow-up 348 (C12i10, C12c4, C12d3): when her next plan starts once the pause moves it. */
export function NextPlanLine({
  asked = false,
  nextPlan,
}: {
  /** Still in review: «empezaría». */
  asked?: boolean;
  nextPlan: MovedNextPlan;
}) {
  return (
    <View style={styles.ruled}>
      <InfoRow
        icon="calendar"
        note={`Antes, el ${dayMonth(nextPlan.startsOn)}`}
        text={`Tu próximo plan ${asked ? "empezaría" : "empieza"} el ${dayMonth(nextPlan.startsOnAfter)}`}
      />
    </View>
  );
}

/** A row's icon on its 40 pt disc (follow-up 361). */
export function IconDisc({ icon }: { icon: GlyphName }) {
  return (
    <View style={styles.disc}>
      <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
    </View>
  );
}

/** Mi plan's list: what she can do or should know, as rows between lines. */
export function ActionRows({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <View style={styles.group} testID="subscription-rows">
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index === 0 ? null : <View style={styles.hairline} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

/** A row that opens something. */
export function ActionRow({
  icon,
  label,
  note,
  onPress,
}: {
  icon: GlyphName;
  label: string;
  note?: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityHint={note}
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <IconDisc icon={icon} />
      <View style={styles.rowBody}>
        <Text variant="titulo-fila">{label}</Text>
        {note === undefined ? null : <Text variant="secundario">{note}</Text>}
      </View>
      <Chevron flush size={18} strokeWidth={1.7} tone="muted" />
    </Pressable>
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
  group: { ...surfaces.card, marginTop: spacing.sm, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.md,
  },
  rowBody: { flex: 1, gap: spacing.xxs },
  ruled: { borderTopColor: colors.hairline, borderTopWidth: 1 },
});
