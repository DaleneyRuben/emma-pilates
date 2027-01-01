import { formatDateTime, formatListDate, type UpcomingBookingDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  Chevron,
  ClassThumb,
  colors,
  ConfirmationSheet,
  formatCancellationWindow,
  formatStartTime,
  formatTimeRange,
  isInsideCancellationWindow,
  SheetFact,
  spacing,
  StatePill,
  Text,
  useMountedAt,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { bookedSubscription, isGuestPass } from "./booked-subscription";

type BookingAction = {
  label: string;
  onPress: () => void;
  testID: string;
};

/**
 * What a booking offers: leaving the waitlist, rescheduling inside the
 * Cancellation Window, or cancelling outside it. Inside the window a late
 * cancellation is still allowed (M13, ADR-0016): given `onOpen`, it opens the
 * class detail, whose sheet says the class is deducted. Until the window is
 * known (a Studio Setting, BKM-004) a booking offers neither rather than guess.
 */
export function useBookingAction({
  cancellationWindowMinutes,
  closed = false,
  item,
  onCancel,
  onLeave,
  onOpen,
  onReschedule,
}: {
  cancellationWindowMinutes: number | undefined;
  /** Before the studio opens booking there is no class to change to. */
  closed?: boolean;
  item: UpcomingBookingDto;
  onCancel: () => void;
  onLeave: () => void;
  onOpen?: () => void;
  onReschedule: () => void;
}): { action: BookingAction | null; insideWindow: boolean; lateCancel: BookingAction | null } {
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
          ? closed
            ? null
            : {
                label: "Cambiar clase",
                onPress: onReschedule,
                testID: `booking-reschedule-${item.bookingId}`,
              }
          : {
              label: "Cancelar reserva",
              onPress: onCancel,
              testID: `booking-cancel-${item.bookingId}`,
            };
  const lateCancel =
    insideWindow && onOpen !== undefined
      ? {
          label: "Cancelar reserva",
          onPress: onOpen,
          testID: `booking-late-cancel-${item.bookingId}`,
        }
      : null;
  return { action, insideWindow, lateCancel };
}

/**
 * A row of Mis reservas' «Después» list (redesign C05, owner decision 6; kit
 * 25-mis-reservas): the class drawing, the day and hour first, the class and
 * «trainer · branch». A booking opens its class detail, where she cancels it;
 * inside the window it says the time left and keeps «Cambiar clase» under it. A
 * waitlist place (C05l2) is a state label that opens nothing, with «Salir de
 * la lista de espera» under it.
 */
export function BookingRow({
  cancellationWindowMinutes,
  closed,
  item,
  onLeave,
  onOpen,
  onReschedule,
  today,
}: {
  cancellationWindowMinutes: number | undefined;
  /** Before the studio opens booking there is no class to change to. */
  closed?: boolean;
  item: UpcomingBookingDto;
  onLeave: () => void;
  onOpen: () => void;
  onReschedule: () => void;
  /** Bolivia's civil date, so a class today says «Hoy» (C05i). */
  today: string;
}) {
  const { action, insideWindow } = useBookingAction({
    cancellationWindowMinutes,
    closed,
    item,
    // A booking outside the window is cancelled from its detail.
    onCancel: onOpen,
    onLeave,
    onReschedule,
  });
  const waitlist = item.kind === "waitlist";
  // Kit C05: «mié 2 dic · 18:30», then «Camila Rojas · Achumani»; audit
  // CD-13 (C05i): «Hoy · 12:00» for a class today.
  const civil = boliviaCivilDate(new Date(item.startsAt));
  const when = `${civil === today ? "Hoy" : formatListDate(civil)} · ${formatStartTime(item.startsAt)}`;
  const detail =
    insideWindow && cancellationWindowMinutes !== undefined
      ? `${formatTimeRange(item.startsAt, item.endsAt)} · faltan menos de ${formatCancellationWindow(cancellationWindowMinutes)}`
      : `${item.trainerName} · ${item.branchName}`;
  const label = `${when}, ${item.classTypeName}, ${detail}${waitlist ? ", En lista de espera" : ""}`;
  const content = (
    <>
      <ClassThumb classType={item.classTypeName} />
      <View style={styles.rowTexts}>
        <Text variant="titulo-seccion">{when}</Text>
        <Text variant="compacto-600">{item.classTypeName}</Text>
        <Text variant="secundario">{detail}</Text>
        {waitlist ? <StatePill style={styles.rowPill}>En lista de espera</StatePill> : null}
      </View>
      {waitlist ? null : <Chevron flush size={16} />}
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
          {/* CLI-023: what ends something is red; changing her class is not. */}
          <Text tone={waitlist ? "destructivo" : undefined} variant="enlace-secundario">
            {link.label}
          </Text>
        </Pressable>
      )}
    </View>
  );
}

/**
 * C05c's facts inside the cancel sheet: the class, then that it returns to
 * the Plan, as rows with icon discs and no card (audit row 24). A guest class
 * returns to no plan: C05c3 says she can book another one with her pass.
 */
export function CancelBookingFacts({
  booking,
  view,
}: {
  booking: UpcomingBookingDto;
  /** Her plan as read, to tell the Guest Pass the class took (C05c3). */
  view: Parameters<typeof bookedSubscription>[0];
}) {
  const guest = isGuestPass(bookedSubscription(view, booking.subscriptionId));
  return (
    <View style={styles.facts} testID="cancel-facts">
      <SheetFact
        icon="calendar"
        note={`${booking.trainerName} · ${booking.branchName}`}
        text={`${booking.classTypeName} · ${formatDateTime(booking.startsAt)}`}
      />
      <SheetFact
        icon="undo"
        text={guest ? "Podrás reservar otra clase" : "La clase vuelve a tu plan"}
      />
    </View>
  );
}

/** Which place she gives up: she may hold several (rule R13). */
export function LeaveWaitlistSheet({
  onConfirm,
  onDismiss,
  place,
}: {
  onConfirm: (place: UpcomingBookingDto) => void;
  onDismiss: () => void;
  place: UpcomingBookingDto | null;
}) {
  return (
    <ConfirmationSheet
      confirmLabel="Sí, salir de la lista"
      confirmTestID="booking-leave-confirm"
      onConfirm={() => (place === null ? undefined : onConfirm(place))}
      onDismiss={onDismiss}
      testID="booking-leave-sheet"
      title="¿Salir de la lista de espera?"
      visible={place !== null}
    >
      {place === null ? null : (
        <View style={styles.facts} testID="leave-waitlist-facts">
          <SheetFact
            icon="calendar"
            note={`${place.trainerName} · ${place.branchName}`}
            text={`${place.classTypeName} · ${formatDateTime(place.startsAt)}`}
          />
        </View>
      )}
    </ConfirmationSheet>
  );
}

const styles = StyleSheet.create({
  facts: { gap: spacing.smLg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.md,
  },
  // Kit `linked`: the link under the texts, 58 pt in (the 48 pt drawing + 10).
  rowLink: {
    alignSelf: "flex-start",
    justifyContent: "center",
    marginLeft: 48 + spacing.smLg,
    marginTop: -spacing.sm,
    minHeight: 44,
  },
  rowPill: { alignSelf: "flex-start", marginTop: spacing.xs },
  rowPressed: { backgroundColor: colors.rowHover },
  rowTexts: { flex: 1, gap: 1, minWidth: 0 },
});
