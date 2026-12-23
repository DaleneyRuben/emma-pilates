import { cancelBooking, type SessionOwnBookingDto } from "@pilates/api-contracts";
import {
  ConfirmationSheet,
  formatCancellationWindow,
  formatStartTime,
  InlineError,
  PrimaryButton,
  useMountedAt,
} from "@pilates/mobile-core";
import { useRef, useState } from "react";
import { View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { BlockedFooter } from "./blocked-footer";
import { actionFailure } from "./action-failure";
import { bookingRejectionMessage, problemCode } from "./booking-rejection-copy";

/** Why she cannot book while she holds another class at that time (C04q, follow-up 337h). */
const overlappingReason = (booking: SessionOwnBookingDto) =>
  `Ya tienes otra reserva a las ${formatStartTime(booking.startsAt)}.`;

/**
 * Walkthrough n.º 1 (C04p, C04q): the class detail's footer when she already
 * booked this class, or holds another one at that time.
 */
export function OwnBookingFooter({
  booking,
  cancellationWindowMinutes,
  guest = false,
  onCancelled,
  onFailureShown,
  onLateHandled,
  onOpenBooking,
  openLateCancel = false,
}: {
  booking: SessionOwnBookingDto;
  cancellationWindowMinutes: number | undefined;
  /** C04z4: her class came from her Guest Pass, which a late cancel loses. */
  guest?: boolean;
  onCancelled: () => Promise<unknown>;
  /** The failure's sentence has its place on the screen, which may be out of sight. */
  onFailureShown?: () => void;
  /** Kept by the screen, so a remounted footer does not open the sheet again. */
  onLateHandled?: () => void;
  onOpenBooking: () => void;
  /** AFT-017a: past the deadline, the late-cancel sheet opens by itself. */
  openLateCancel?: boolean;
}) {
  if (booking.relation === "overlapping") {
    return (
      <BlockedFooter
        action={{ label: "Ver esa reserva", onPress: onOpenBooking, testID: "session-own-booking" }}
        reason={overlappingReason(booking)}
      />
    );
  }
  return (
    <BookedFooter
      booking={booking}
      cancellationWindowMinutes={cancellationWindowMinutes}
      guest={guest}
      onCancelled={onCancelled}
      onFailureShown={onFailureShown}
      onLateHandled={onLateHandled}
      openLateCancel={openLateCancel}
    />
  );
}

function BookedFooter({
  booking,
  cancellationWindowMinutes,
  guest,
  onCancelled,
  onFailureShown,
  onLateHandled = () => undefined,
  openLateCancel,
}: {
  booking: SessionOwnBookingDto;
  cancellationWindowMinutes: number | undefined;
  guest: boolean;
  onCancelled: () => Promise<unknown>;
  onFailureShown?: () => void;
  onLateHandled?: () => void;
  openLateCancel: boolean;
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
  // AFT-017a: asked for on arrival, the late sheet stands until she closes or
  // answers it, and only once the window is known to have started.
  const arrivedAt = useMountedAt();
  const lateSheet =
    confirming === "late" ||
    (openLateCancel &&
      confirming === null &&
      !busy &&
      deadline !== null &&
      deadline.getTime() <= arrivedAt);

  const cancel = async () => {
    if (started.current) return;
    started.current = true;
    onLateHandled();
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
    } catch (error) {
      setFailure(actionFailure("No pudimos cancelar la reserva.", error));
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
        <View onLayout={onFailureShown} testID="session-cancel-failure">
          <InlineError centered field>
            {failure}
          </InlineError>
        </View>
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
        confirmLabel={guest ? "Cancelar y perder mi clase" : "Cancelar y descontar la clase"}
        confirmTestID="session-late-cancel-confirm"
        note={
          cancellationWindowMinutes === undefined
            ? undefined
            : `Faltan menos de ${formatCancellationWindow(cancellationWindowMinutes)}: ${guest ? "pierdes tu clase de invitada" : "se descuenta de tu plan"}.`
        }
        onConfirm={() => void cancel()}
        onDismiss={() => {
          onLateHandled();
          setConfirming(null);
        }}
        testID="session-late-cancel-sheet"
        title="¿Cancelar esta reserva?"
        visible={lateSheet}
      />
    </>
  );
}
