import { formatDateTime } from "@pilates/api-contracts";
import {
  attendeesLabel,
  classFigureWhite,
  colors,
  formatCancellationWindow,
  formatStartTime,
  formatTimeRange,
  Glyph,
  rosa,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { useBookingAction } from "./booking-card";
import { placesWords } from "./session-row";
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
      : // Kit C05: only the last place or a full class is worth a label.
        item.capacity - item.bookedCount <= 1
        ? placesWords(item.capacity - item.bookedCount)
        : undefined;
  const label = [
    [eyebrow, title, places, detail, freeUntil].filter(Boolean).join(", "),
    attendees.length === 0 ? undefined : attendeesLabel(attendees.length),
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <View style={styles.hero} testID="bookings-next-class">
      {/* Redesign C05 (kit heroBig): the class drawing top right, out of the text's way. */}
      <Image
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        resizeMode="contain"
        source={classFigureWhite(item.classTypeName)}
        style={styles.figure}
      />
      <View accessibilityLabel={label} accessible style={styles.content}>
        <View style={styles.top}>
          <View style={styles.pill}>
            <Text variant="pastilla">{eyebrow}</Text>
          </View>
          {places === undefined ? null : (
            <Text tone="onDark" variant="pastilla">
              {places}
            </Text>
          )}
        </View>
        <Text style={styles.hour} tone="onDark" variant="hora-grande">
          {formatStartTime(item.startsAt)}
        </Text>
        <Text tone="onDark" variant="titulo-seccion">
          {item.classTypeName}
        </Text>
        <View style={styles.line}>
          <Glyph
            color={colors.onEmphasis}
            name={insideWindow ? "clock" : "pin"}
            size={16}
            strokeWidth={1.7}
          />
          <Text style={styles.lineText} tone="onDark" variant="compacto">
            {detail}
          </Text>
        </View>
        {freeUntil === undefined ? null : (
          <View style={styles.freeUntil}>
            <Glyph color={colors.onEmphasis} name="clock" size={16} strokeWidth={1.7} />
            <Text tone="onDark" variant="compacto-600">
              {freeUntil}
            </Text>
          </View>
        )}
      </View>
      {action === null ? null : (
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
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  action: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 },
  content: { gap: 5 },
  figure: { height: 110, opacity: 0.9, position: "absolute", right: -12, top: 14, width: 150 },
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
  hero: {
    ...surfaces.emphasis,
    overflow: "hidden",
    paddingBottom: spacing.xs,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lg,
  },
  hour: { marginTop: spacing.smd },
  line: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
  lineText: { flexShrink: 1 },
  pill: {
    alignSelf: "flex-start",
    backgroundColor: colors.card,
    borderRadius: 8,
    height: 24,
    justifyContent: "center",
    paddingHorizontal: spacing.sm,
  },
  top: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
});
