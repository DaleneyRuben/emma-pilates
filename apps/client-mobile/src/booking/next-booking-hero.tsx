import { formatDateTime } from "@pilates/api-contracts";
import {
  attendeesLabel,
  colors,
  formatCancellationWindow,
  formatStartTime,
  formatTimeRange,
  Glyph,
  HeroAttendees,
  rosa,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useBookingAction } from "./booking-card";
import { freePlacesLabel } from "./free-places";
import { classDayWord } from "./next-class-hero";

/**
 * C05's next booked class: the 600 hero with the day, the time and the class,
 * the branch and the trainer (or the Cancellation Window's note), who else is
 * coming, and its action as a white underlined link at the hero's foot.
 */
export function NextBookingHero({
  today,
  ...props
}: Parameters<typeof useBookingAction>[0] & { today: string }) {
  const { action, insideWindow } = useBookingAction(props);
  const { cancellationWindowMinutes: window, item } = props;
  // Owner decision 1 (2026-12-01, rule 34): a client never sees who else is coming.
  const attendees: readonly string[] = [];
  const eyebrow = `Próxima · ${classDayWord(item.startsAt, today)}`;
  const title = `${formatStartTime(item.startsAt)} · ${item.classTypeName}`;
  const detail =
    insideWindow && window !== undefined
      ? `${formatTimeRange(item.startsAt, item.endsAt)} · faltan menos de ${formatCancellationWindow(window)}`
      : `${item.branchName} · ${item.trainerName}`;
  // E23 (owner decision 6, C05): outside the window the card says until when
  // she cancels for free; inside it the detail line already says it is too late.
  const freeUntil =
    insideWindow || window === undefined
      ? undefined
      : `Cancelas gratis hasta ${formatDateTime(new Date(new Date(item.startsAt).getTime() - window * 60_000))}`;
  // A server older than the attendee read leaves the places out.
  const places =
    item.capacity === undefined || item.bookedCount === undefined
      ? undefined
      : freePlacesLabel(item.capacity - item.bookedCount, item.capacity);
  const label = [
    [eyebrow, title, places, detail, freeUntil].filter(Boolean).join(", "),
    attendees.length === 0 ? undefined : attendeesLabel(attendees.length),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <View style={styles.hero} testID="bookings-next-class">
      <View accessibilityLabel={label} accessible style={styles.content}>
        <View style={styles.top}>
          <Text style={styles.eyebrow} tone="onDark" variant="etiqueta">
            {eyebrow}
          </Text>
          {places === undefined ? null : (
            <Text tone="onDark" variant="pastilla">
              {places}
            </Text>
          )}
        </View>
        <Text tone="onDark" variant="titulo-bloque">
          {title}
        </Text>
        <Text tone="onDark" variant="cuerpo">
          {detail}
        </Text>
        {freeUntil === undefined ? null : (
          <View style={styles.freeUntil}>
            <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
            <Text tone="onDark" variant="compacto-600">
              {freeUntil}
            </Text>
          </View>
        )}
        <HeroAttendees initials={attendees} />
      </View>
      {action === null ? null : (
        <View style={styles.actionRow}>
          <Pressable
            accessibilityLabel={action.label}
            accessibilityRole="button"
            hitSlop={spacing.sm}
            onPress={action.onPress}
            style={styles.action}
            testID={action.testID}
          >
            <Text tone="onDark" variant="enlace">
              {action.label}
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { justifyContent: "center", minHeight: 32 },
  actionRow: { alignItems: "flex-end" },
  content: { gap: spacing.smd },
  // The kit's note line: a rule of Arcilla over it, the clock and the deadline.
  freeUntil: {
    alignItems: "center",
    borderTopColor: rosa[400],
    borderTopWidth: 1,
    flexDirection: "row",
    gap: spacing.smd,
    marginTop: spacing.smd,
    paddingTop: spacing.smLg,
  },
  eyebrow: { flexShrink: 1 },
  hero: { ...surfaces.emphasis, gap: spacing.xs, padding: spacing.xlSm },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
});
