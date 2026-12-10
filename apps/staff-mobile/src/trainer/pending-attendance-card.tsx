import type { TrainerScheduleSessionDto } from "@pilates/api-contracts";
import { Chevron, classFigureWhite, MainCard, spacing, Text } from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { capacityLine, fullLabel, isFull } from "../ui/capacity-text";
import { startTime } from "../ui/session-time";
import { moreWithoutAttendance, pendingCardDetail } from "./pending-attendance";

/** The tag on the card and on today's rows (E-I14). */
export const pendingAttendanceTag = "Falta tomar asistencia";

/**
 * Owner round 4 (follow-up 336, E-I14–E-I14d, tablet E-I14T–E-I14dT): the
 * oldest class without attendance leads Mi agenda, tagged, with when it ended
 * and its places; «+N clases más sin asistencia ›» opens the sheet and
 * «Tomar asistencia ›» its attendance list (E-I06).
 */
export function PendingAttendanceCard({
  more,
  now,
  onMore,
  onOpen,
  session,
}: {
  /** How many other classes wait for attendance. */
  more: number;
  now: Date;
  onMore: () => void;
  onOpen: (sessionId: string) => void;
  session: TrainerScheduleSessionDto;
}) {
  const places = isFull(session) ? fullLabel : capacityLine(session);
  const title = `${startTime(session.startsAt, session.endsAt)} · ${session.classTypeName}`;
  const detail = pendingCardDetail(session, now);
  return (
    <MainCard
      compact
      figure={{ bottom: 50, right: 0, source: classFigureWhite(session.classTypeName), width: 118 }}
      lines={[{ text: detail }, { icon: "person", text: places }]}
      link={{
        accessibilityLabel: `${pendingAttendanceTag}: ${title}, ${detail}. Tomar asistencia`,
        label: "Tomar asistencia",
        onPress: () => onOpen(session.sessionId),
        testID: "pending-attendance-open",
      }}
      tag={pendingAttendanceTag}
      testID="pending-attendance-card"
      title={title}
    >
      {more === 0 ? null : (
        <Pressable
          accessibilityLabel={moreWithoutAttendance(more)}
          accessibilityRole="button"
          onPress={onMore}
          style={({ pressed }) => [styles.target, pressed && styles.pressed]}
          testID="pending-attendance-more"
        >
          <View style={styles.chip}>
            <Text tone="onDark" variant="compacto-600">
              {moreWithoutAttendance(more)}
            </Text>
            <Chevron size={16} strokeWidth={1.7} tone="onDark" />
          </View>
        </Pressable>
      )}
    </MainCard>
  );
}

const styles = StyleSheet.create({
  // Board E-I14b `chip`: a 32 pt translucent pill in a 44 pt target.
  chip: {
    alignItems: "center",
    backgroundColor: "rgba(255,251,251,0.14)",
    borderColor: "rgba(255,251,251,0.55)",
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
    height: 32,
    paddingLeft: spacing.md,
    paddingRight: spacing.sm,
  },
  pressed: { opacity: 0.7 },
  target: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 },
});
