import { formatListDate, type TrainerScheduleSessionDto } from "@pilates/api-contracts";
import { Chevron, colors, FormSheet, SheetHeading, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { PlainRowGroup } from "../ui/plain-rows";
import { minutesLabel, startTime } from "../ui/session-time";
import { attendanceDeadlineLabel } from "./pending-attendance";

/**
 * Owner round 4 (E-I14c, tablet E-I14cT centred 540): «Clases sin asistencia»
 * with its count, the deadline «Márcalas antes del mar 8 dic», and one row
 * per class (hour and length, class, day and branch), each opening its
 * attendance list (E-I06).
 */
export function PendingAttendanceSheet({
  classes,
  now,
  onClose,
  onOpen,
}: {
  classes: readonly TrainerScheduleSessionDto[];
  now: Date;
  onClose: () => void;
  onOpen: (sessionId: string) => void;
}) {
  const deadline = attendanceDeadlineLabel(
    classes.map((item) => item.startsAt),
    now,
  );
  return (
    <FormSheet
      closeTestID="pending-attendance-sheet-close"
      onClose={onClose}
      testID="pending-attendance-sheet"
      visible
    >
      <View style={styles.heading}>
        <View style={styles.titleRow}>
          <SheetHeading style={styles.title}>Clases sin asistencia</SheetHeading>
          <View
            accessibilityLabel={`${classes.length} sin asistencia`}
            accessible
            style={styles.count}
          >
            <Text tone="onDark" variant="pastilla">
              {String(classes.length)}
            </Text>
          </View>
        </View>
        <Text variant="compacto">{`Márcalas antes del ${deadline}`}</Text>
      </View>
      <PlainRowGroup testID="pending-attendance-list">
        {classes.map((item) => {
          const time = startTime(item.startsAt, item.endsAt);
          const length = minutesLabel(item.startsAt, item.endsAt);
          const detail = `${formatListDate(item.startsAt)} · ${item.branchName}`;
          return (
            <Pressable
              accessibilityLabel={`${item.classTypeName}, ${detail}, ${time}, ${length}`}
              accessibilityRole="button"
              key={item.sessionId}
              onPress={() => onOpen(item.sessionId)}
              style={({ pressed }) => [styles.row, pressed && styles.pressed]}
              testID={`pending-attendance-row-${item.sessionId}`}
            >
              <View style={styles.time}>
                <Text variant="titulo-lista">{time}</Text>
                <Text variant="secundario">{length}</Text>
              </View>
              <View style={styles.body}>
                <Text variant="titulo-fila">{item.classTypeName}</Text>
                <Text numberOfLines={1} variant="secundario">
                  {detail}
                </Text>
              </View>
              <Chevron size={16} strokeWidth={1.7} />
            </Pressable>
          );
        })}
      </PlainRowGroup>
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: 1, minWidth: 0 },
  // Board E-I14c: a 24 pt rosa profundo disc with the count.
  count: {
    alignItems: "center",
    backgroundColor: colors.primary,
    borderRadius: 12,
    height: 24,
    justifyContent: "center",
    minWidth: 24,
    paddingHorizontal: 7,
  },
  heading: { gap: spacing.xs, paddingRight: 40 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.lg,
    minHeight: 64,
    paddingLeft: spacing.mdLg,
    paddingRight: spacing.md,
    paddingVertical: spacing.md,
  },
  time: { gap: spacing.xxs, width: 56 },
  title: { paddingRight: 0 },
  titleRow: { alignItems: "center", flexDirection: "row", gap: spacing.sm },
});
