import type { SessionAvailabilityDto } from "@pilates/api-contracts";
import {
  colors,
  formatStartTime,
  formatTimeRange,
  Glyph,
  radii,
  spacing,
  surfaces,
  Text,
  ClassThumb,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Children, Fragment } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { placesWords } from "./session-row";

/** C06's «Otras clases de hoy»: one block between lines, its rows divided by 100 hairlines. */
export function RescheduleOptions({ children }: { children: ReactNode }) {
  return (
    <View style={styles.group} testID="reschedule-options">
      {Children.toArray(children).map((child, index) => (
        <Fragment key={index}>
          {index === 0 ? null : <View style={styles.hairline} />}
          {child}
        </Fragment>
      ))}
    </View>
  );
}

/**
 * One alternative (redesign C06, lote 3): the class's drawing, the hour first,
 * the class, «Trainer · N lugares», and its mark; the chosen one is a filled
 * rosa profundo row with white text and a white mark.
 */
export function RescheduleOption({
  onPress,
  selected,
  session,
}: {
  onPress: () => void;
  selected: boolean;
  session: SessionAvailabilityDto;
}) {
  const tone = selected ? "onDark" : "ink";
  return (
    <Pressable
      accessibilityLabel={`${session.classTypeName} ${formatTimeRange(session.startsAt, session.endsAt)}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={[styles.row, selected && styles.rowOn]}
      testID={`reschedule-option-${session.id}`}
    >
      <ClassThumb classType={session.classTypeName} />
      <View style={styles.body}>
        <Text testID="reschedule-time" tone={tone} variant="hora-lista">
          {formatStartTime(session.startsAt)}
        </Text>
        <Text tone={tone} variant="compacto-600">
          {session.classTypeName}
        </Text>
        <Text tone={tone} variant="secundario">
          {`${session.trainerName} · ${placesWords(session.availableSeats)}`}
        </Text>
      </View>
      <View style={[styles.radio, selected && styles.radioOn]} testID="reschedule-radio">
        {selected ? <Glyph color={colors.primary} name="check" size={14} strokeWidth={2} /> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  group: { ...surfaces.card, overflow: "hidden" },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  radio: {
    alignItems: "center",
    borderColor: colors.border,
    borderRadius: radii.pill,
    borderWidth: 1.5,
    height: 24,
    justifyContent: "center",
    width: 24,
  },
  radioOn: { backgroundColor: colors.card, borderColor: colors.card },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 64,
    paddingVertical: spacing.smLg,
  },
  rowOn: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
});
