import { formatDateTime, formatListDate, type UpcomingBookingDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Chevron,
  ClassThumb,
  colors,
  dayChipLabel,
  formatCancellationWindow,
  formatStartTime,
  formatTimeRange,
  Glyph,
  type GlyphName,
  isInsideCancellationWindow,
  radii,
  rosa,
  spacing,
  StatePill,
  Text,
  useMountedAt,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

export function DayTile({ startsAt, today }: { startsAt: string; today: string }) {
  const civil = boliviaCivilDate(new Date(startsAt));
  const day = dayChipLabel(civil);
  return (
    <View style={styles.day} testID="booking-day-tile">
      <Text variant="etiqueta">{civil === today ? "Hoy" : day.weekday}</Text>
      <Text variant="cifra">{day.day}</Text>
    </View>
  );
}

type BookingAction = {
  label: string;
  onPress: () => void;
  testID: string;
};

/**
 * What a booking offers: leaving the waitlist, rescheduling inside the
 * Cancellation Window, or cancelling outside it. Until the window is known
 * (a Studio Setting, BKM-004) a booking offers neither rather than guess.
 */
export function useBookingAction({
  cancellationWindowMinutes,
  item,
  onCancel,
  onLeave,
  onReschedule,
}: {
  cancellationWindowMinutes: number | undefined;
  item: UpcomingBookingDto;
  onCancel: () => void;
  onLeave: () => void;
  onReschedule: () => void;
}): { action: BookingAction | null; insideWindow: boolean } {
  const mountedAt = useMountedAt();
  const windowKnown = cancellationWindowMinutes !== undefined;
  const insideWindow =
    item.kind === "booking" &&
    windowKnown &&
    isInsideCancellationWindow(item.startsAt, new Date(mountedAt), cancellationWindowMinutes);
  const action =
    item.kind === "waitlist"
      ? {
          label: "Salir de la lista de espera",
          onPress: onLeave,
          testID: `booking-leave-waitlist-${item.waitlistEntryId}`,
        }
      : !windowKnown
        ? null
        : insideWindow
          ? {
              label: "Reprogramar",
              onPress: onReschedule,
              testID: `booking-reschedule-${item.bookingId}`,
            }
          : {
              label: "Cancelar reserva",
              onPress: onCancel,
              testID: `booking-cancel-${item.bookingId}`,
            };
  return { action, insideWindow };
}

/**
 * A row of Mis reservas' «Después» list (redesign C05, owner decision 6; kit
 * 25-mis-reservas): the class drawing, the day and hour first, the class and
 * «trainer · branch». A booking opens its class detail, where she cancels it;
 * inside the window it says the time left and keeps «Reprogramar» under it. A
 * waitlist place (C05l2) is a state label that opens nothing, with «Salir de
 * la lista de espera» under it.
 */
export function BookingRow({
  cancellationWindowMinutes,
  item,
  onLeave,
  onOpen,
  onReschedule,
}: {
  cancellationWindowMinutes: number | undefined;
  item: UpcomingBookingDto;
  onLeave: () => void;
  onOpen: () => void;
  onReschedule: () => void;
}) {
  const { action, insideWindow } = useBookingAction({
    cancellationWindowMinutes,
    item,
    // A booking outside the window is cancelled from its detail.
    onCancel: onOpen,
    onLeave,
    onReschedule,
  });
  const waitlist = item.kind === "waitlist";
  // Kit C05: «mié 2 dic · 18:30», then «Camila Rojas · Achumani».
  const when = `${formatListDate(boliviaCivilDate(new Date(item.startsAt)))} · ${formatStartTime(item.startsAt)}`;
  const detail =
    insideWindow && cancellationWindowMinutes !== undefined
      ? `${formatTimeRange(item.startsAt, item.endsAt)} · faltan menos de ${formatCancellationWindow(cancellationWindowMinutes)}`
      : `${item.trainerName} · ${item.branchName}`;
  const label = `${when}, ${item.classTypeName}, ${detail}${waitlist ? ", En lista de espera" : ""}`;
  const content = (
    <>
      <ClassThumb classType={item.classTypeName} />
      <View style={styles.rowTexts}>
        <Text variant="titulo-lista">{when}</Text>
        <Text variant="compacto-600">{item.classTypeName}</Text>
        <Text variant="secundario">{detail}</Text>
        {waitlist ? <StatePill style={styles.rowPill}>En lista de espera</StatePill> : null}
      </View>
      {waitlist ? null : <Chevron size={16} strokeWidth={1.7} />}
    </>
  );
  const testID = `booking-row-${item.bookingId ?? item.waitlistEntryId}`;
  const link = waitlist || insideWindow ? action : null;
  return (
    <View>
      {waitlist ? (
        <View accessibilityLabel={label} accessible style={styles.row} testID={testID}>
          {content}
        </View>
      ) : (
        <Pressable
          accessibilityLabel={label}
          accessibilityRole="button"
          onPress={onOpen}
          style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
          testID={testID}
        >
          {content}
        </Pressable>
      )}
      {link === null ? null : (
        <Pressable
          accessibilityRole="button"
          hitSlop={spacing.xs}
          onPress={link.onPress}
          style={styles.rowLink}
          testID={link.testID}
        >
          <Text variant="enlace-secundario">{link.label}</Text>
        </Pressable>
      )}
    </View>
  );
}

/** One fact of C05c's sheet (kit `fact`): the icon on a 40 pt 100 disc, the line, its note. */
function SheetFact({ icon, note, text }: { icon: GlyphName; note?: string; text: string }) {
  return (
    <View style={styles.fact} testID="cancel-fact">
      <View style={styles.factDisc} testID="cancel-fact-disc">
        <Glyph color={colors.text} name={icon} size={20} strokeWidth={1.7} />
      </View>
      <View style={styles.rowTexts}>
        <Text variant="compacto-600">{text}</Text>
        {note === undefined ? null : <Text variant="secundario">{note}</Text>}
      </View>
    </View>
  );
}

/**
 * C05c's facts inside the cancel sheet: the class, then that it returns to
 * the Plan, as rows with icon discs and no card (audit row 24).
 */
export function CancelBookingFacts({ booking }: { booking: UpcomingBookingDto }) {
  return (
    <View style={styles.facts} testID="cancel-facts">
      <SheetFact
        icon="calendar"
        note={`${booking.trainerName} · ${booking.branchName}`}
        text={`${booking.classTypeName} · ${formatDateTime(booking.startsAt)}`}
      />
      <SheetFact icon="undo" text="La clase vuelve a tu plan" />
    </View>
  );
}

const styles = StyleSheet.create({
  day: {
    alignItems: "center",
    backgroundColor: colors.primaryTint,
    borderColor: colors.borderSoft,
    borderRadius: radii.inset,
    borderWidth: 1,
    flexShrink: 0,
    height: 56,
    justifyContent: "center",
    width: 52,
  },
  fact: { alignItems: "center", flexDirection: "row", gap: spacing.md, minHeight: 44 },
  factDisc: {
    alignItems: "center",
    backgroundColor: rosa[100],
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  facts: { gap: spacing.smLg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.smLg,
  },
  // Kit `linked`: the link under the texts, 70 pt in (12 + the 48 pt drawing + 10).
  rowLink: {
    alignSelf: "flex-start",
    justifyContent: "center",
    marginLeft: spacing.md + 48 + spacing.smLg,
    marginTop: -spacing.sm,
    minHeight: 44,
  },
  rowPill: { alignSelf: "flex-start", marginTop: spacing.xs },
  rowPressed: { backgroundColor: colors.rowHover },
  rowTexts: { flex: 1, gap: 1, minWidth: 0 },
});
