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

export type PlanNotice = { icon: GlyphName; text: string; note?: string };

/**
 * Finding 54 (follow-up 259 A, Rosa Emma C12n): Mi plan's notices as one
 * block between lines, an icon on a 50 disc each, so the plan card stays the one focus.
 */
export function NoticeList({ notices }: { notices: readonly PlanNotice[] }) {
  return (
    <View style={styles.notices} testID="subscription-notices">
      {notices.map((notice, index) => (
        <NoticeLine key={notice.text} notice={notice} ruled={index > 0} />
      ))}
    </View>
  );
}

function NoticeLine({
  iconSize,
  notice,
  ruled,
}: {
  iconSize?: number;
  notice: PlanNotice;
  ruled: boolean;
}) {
  return (
    <View style={[styles.notice, ruled && styles.noticeRule]}>
      <IconDisc icon={notice.icon} size={iconSize} />
      <View style={styles.noticeBody}>
        <Text variant="titulo-fila">{notice.text}</Text>
        {notice.note === undefined ? null : <Text variant="secundario">{notice.note}</Text>}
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
    <NoticeLine
      iconSize={20}
      notice={{
        icon: "calendar",
        text: `Tu próximo plan ${asked ? "empezaría" : "empieza"} el ${dayMonth(nextPlan.startsOnAfter)}`,
        note: `Antes, el ${dayMonth(nextPlan.startsOn)}`,
      }}
      ruled
    />
  );
}

function IconDisc({ icon, size = 18 }: { icon: GlyphName; size?: number }) {
  return (
    <View style={styles.disc}>
      <Glyph color={colors.text} name={icon} size={size} strokeWidth={1.7} />
    </View>
  );
}

/** «Tu plan»: renewing and freezing as rows between lines. */
export function ActionRows({ children }: { children: ReactNode }) {
  const rows = Children.toArray(children);
  return (
    <View style={styles.group}>
      {rows.map((row, index) => (
        <Fragment key={index}>
          {index === 0 ? null : <View style={styles.hairline} />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

/** A row that opens something, or, without `onPress`, an off row saying why. */
export function ActionRow({
  icon,
  label,
  note,
  onPress,
}: {
  icon: GlyphName;
  label: string;
  note: string;
  onPress?: () => void;
}) {
  const content = (
    <>
      <IconDisc icon={icon} />
      <View style={styles.rowBody}>
        <Text variant="titulo-fila">{label}</Text>
        <Text variant="secundario">{note}</Text>
      </View>
      {onPress === undefined ? null : <Chevron flush size={18} strokeWidth={1.7} tone="muted" />}
    </>
  );
  if (onPress === undefined) {
    return (
      <View accessibilityLabel={`${label}. ${note}`} accessible style={styles.row}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityHint={note}
      accessibilityLabel={label}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Redesign kit `fila`: the icon on a 36 pt 100 disc, the row flush with its lines (344s).
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 18,
    height: 36,
    justifyContent: "center",
    width: 36,
  },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  notice: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.smLg,
  },
  noticeBody: { flex: 1, gap: spacing.xxs },
  noticeRule: { borderTopColor: colors.hairline, borderTopWidth: 1 },
  notices: { ...surfaces.card },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingVertical: spacing.smLg,
  },
  rowBody: { flex: 1, gap: spacing.xxs },
});
