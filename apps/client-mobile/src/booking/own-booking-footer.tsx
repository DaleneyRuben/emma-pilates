import { cancelBooking, type SessionOwnBookingDto } from "@pilates/api-contracts";
import {
  ConfirmationSheet,
  formatCancellationWindow,
  formatStartTime,
  InlineError,
  PrimaryButton,
  TextButton,
} from "@pilates/mobile-core";
import { useRef, useState } from "react";
import { StyleSheet } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { bookingRejectionMessage, problemCode } from "./booking-rejection-copy";

/** Why Reservar is off while she holds another class at that time: the off button's label (C04q). */
export const overlappingReason = (booking: SessionOwnBookingDto) =>
  `Otra reserva a las ${formatStartTime(booking.startsAt)}`;

/**
 * Walkthrough n.º 1 (C04p, C04q): the class detail's footer when she already
 * booked this class, or holds another one at that time.
 */
export function OwnBookingFooter({
  booking,
  cancellationWindowMinutes,
  onCancelled,
  onOpenBooking,
}: {
  booking: SessionOwnBookingDto;
  cancellationWindowMinutes: number | undefined;
  onCancelled: () => Promise<unknown>;
  onOpenBooking: () => void;
}) {
  if (booking.relation === "overlapping") {
    return (
      <>
        <PrimaryButton
          disabled
          disabledReason={overlappingReason(booking)}
          label="Reservar esta clase"
        />
        <TextButton label="Ver esa reserva" onPress={onOpenBooking} testID="session-own-booking" />
      </>
    );
  }
  return (
    <BookedFooter
      booking={booking}
      cancellationWindowMinutes={cancellationWindowMinutes}
      onCancelled={onCancelled}
    />
  );
}

function BookedFooter({
  booking,
  cancellationWindowMinutes,
  onCancelled,
}: {
  booking: SessionOwnBookingDto;
  cancellationWindowMinutes: number | undefined;
  onCancelled: () => Promise<unknown>;
}) {
  const fetcher = useClientFetcher();
  // M13 (C04z2): inside the window the sheet warns the class is deducted.
  const [confirming, setConfirming] = useState<"usual" | "late" | null>(null);
  const [busy, setBusy] = useState(false);
  // Two taps in one frame both read «busy» as false (review), as in Mis reservas.
  const started = useRef(false);
  const [failure, setFailure] = useState<string | null>(null);
  const deadline =
    cancellationWindowMinutes === undefined
      ? null
      : new Date(new Date(booking.startsAt).getTime() - cancellationWindowMinutes * 60_000);

  const cancel = async () => {
    if (started.current) return;
    started.current = true;
    setConfirming(null);
    setBusy(true);
    setFailure(null);
    try {
      const response = await cancelBooking(booking.bookingId, undefined, fetcher);
      if (response.status === 204) {
        await onCancelled();
        return;
      }
      setFailure(
        bookingRejectionMessage(problemCode(response.data)) ??
          "No pudimos cancelar la reserva. Inténtalo de nuevo.",
      );
    } catch {
      setFailure("No pudimos cancelar la reserva. Inténtalo de nuevo.");
    } finally {
      started.current = false;
      setBusy(false);
    }
  };

  return (
    <>
      {/* C04p (round 2): only the outline Destructivo action; the facts
          already say until when the class returns to the plan (M12). */}
      <PrimaryButton
        busy={busy}
        label="Cancelar reserva"
        onPress={() =>
          setConfirming(deadline !== null && deadline.getTime() <= Date.now() ? "late" : "usual")
        }
        testID="session-cancel"
        tone="error"
      />
      {failure === null ? null : (
        // C04p6, C04p7: a 13 pt sentence under the footer's action.
        <InlineError centered field style={styles.centered}>
          {failure}
        </InlineError>
      )}
      <ConfirmationSheet
        confirmLabel="Sí, cancelar reserva"
        confirmTestID="session-cancel-confirm"
        // Left open until the window started, it warns first (ADR-0016).
        onConfirm={() =>
          deadline !== null && deadline.getTime() <= Date.now()
            ? setConfirming("late")
            : void cancel()
        }
        onDismiss={() => setConfirming(null)}
        testID="session-cancel-sheet"
        title="¿Cancelar esta reserva?"
        visible={confirming === "usual"}
      />
      <ConfirmationSheet
        confirmLabel="Cancelar y descontar la clase"
        confirmTestID="session-late-cancel-confirm"
        note={
          cancellationWindowMinutes === undefined
            ? undefined
            : `Faltan menos de ${formatCancellationWindow(cancellationWindowMinutes)}: se descuenta de tu plan.`
        }
        onConfirm={() => void cancel()}
        onDismiss={() => setConfirming(null)}
        testID="session-late-cancel-sheet"
        title="¿Cancelar esta reserva?"
        visible={confirming === "late"}
      />
    </>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
});
