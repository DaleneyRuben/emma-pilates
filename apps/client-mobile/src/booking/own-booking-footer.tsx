import {
  cancelBooking,
  getGetStudioRulesQueryKey,
  getStudioRules,
  type SessionOwnBookingDto,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  ConfirmationSheet,
  formatCancellationWindow,
  formatStartTime,
  InlineError,
  PrimaryButton,
  useMountedAt,
} from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import { View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { BlockedFooter } from "./blocked-footer";
import { actionFailure } from "./action-failure";
import { alreadyCancelled, bookingRejectionMessage, problemCode } from "./booking-rejection-copy";
import { type MovingBooking, useSameDayAlternatives } from "./same-day-alternatives";

/** Idea 14: her class as Reprogramar moves it, and what the server lets move. */
export type MoveOffer = {
  booking: MovingBooking;
  /** Whether the Subscription that holds the class lets it move (never a Guest Pass). */
  movable: (subscriptionId: string | undefined) => boolean;
  onOpen: (booking: MovingBooking) => void;
};

/** Why she cannot book while she holds another class at that time (C04q, follow-up 337h). */
const overlappingReason = (booking: SessionOwnBookingDto) =>
  `Ya tienes otra reserva a las ${formatStartTime(booking.startsAt)}.`;

/** Until when a cancellation returns the class. */
const deadlineOf = (booking: SessionOwnBookingDto, windowMinutes: number) =>
  new Date(booking.startsAt).getTime() - windowMinutes * 60_000;

/**
 * Walkthrough n.º 1 (C04p, C04q): the class detail's footer when she already
 * booked this class, or holds another one at that time.
 */
export function OwnBookingFooter({
  booking,
  cancellationWindowMinutes,
  guest = false,
  move = null,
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
  /** Null when the server would refuse any move: a guest, a Freeze, a plan on hold. */
  move?: MoveOffer | null;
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
      move={move}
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
  move,
  onCancelled,
  onFailureShown,
  onLateHandled = () => undefined,
  openLateCancel,
}: {
  booking: SessionOwnBookingDto;
  cancellationWindowMinutes: number | undefined;
  guest: boolean;
  move: MoveOffer | null;
  onCancelled: () => Promise<unknown>;
  onFailureShown?: () => void;
  onLateHandled?: () => void;
  openLateCancel: boolean;
}) {
  const fetcher = useClientFetcher();
  const queryClient = useQueryClient();
  // M13 (C04z2): inside the window the sheet warns the class is deducted.
  const [confirming, setConfirming] = useState<"usual" | "late" | null>(null);
  const [busy, setBusy] = useState(false);
  // Two taps in one frame both read «busy» as false (review), as in Mis reservas.
  const started = useRef(false);
  const [failure, setFailure] = useState<string | null>(null);
  const deadline =
    cancellationWindowMinutes === undefined
      ? null
      : new Date(deadlineOf(booking, cancellationWindowMinutes));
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

  // Idea 14: asked for as soon as a cancel would be late, so the sheet opens
  // with it. Until it is read, or when it fails, the sheet is the usual one.
  const late = confirming === "late" || (deadline !== null && deadline.getTime() <= arrivedAt);
  const today =
    boliviaCivilDate(new Date(booking.startsAt)) === boliviaCivilDate(new Date(arrivedAt));
  const { alternatives } = useSameDayAlternatives(move?.booking ?? null, {
    enabled: late && today,
  });
  const offer =
    move !== null &&
    !alternatives.isError &&
    alternatives.data !== undefined &&
    alternatives.data.options.length > 0 &&
    move.movable(alternatives.data.subscriptionId)
      ? move
      : null;
  const lateNote = () => {
    if (cancellationWindowMinutes === undefined) return undefined;
    const soon = `Faltan menos de ${formatCancellationWindow(cancellationWindowMinutes)}:`;
    if (guest) return `${soon} pierdes tu clase de invitada.`;
    return offer === null
      ? `${soon} se descuenta de tu plan.`
      : `${soon} si cancelas, se descuenta de tu plan. Si la pasas a otra hora de hoy, no la pierdes.`;
  };

  const askLate = () => {
    setConfirming("late");
    // The places may have gone since the class opened.
    if (alternatives.data !== undefined) void alternatives.refetch();
  };
  /** Null, with the failure said, when the studio's rules cannot be read. */
  const readWindow = async (): Promise<number | null> => {
    setBusy(true);
    setFailure(null);
    try {
      const rules = await getStudioRules(undefined, fetcher);
      if ((rules.status as number) !== 200) throw new Error("studio_rules_unread");
      queryClient.setQueryData(getGetStudioRulesQueryKey(), rules);
      return rules.data.cancellationWindowMinutes;
    } catch (error) {
      setFailure(actionFailure("No pudimos cancelar la reserva.", error));
      return null;
    } finally {
      setBusy(false);
    }
  };
  // ADR-0016: a late cancel spends the class and warns first, so nothing is
  // asked, or sent, before it is known whether this one is late.
  const ask = async () => {
    const minutes = cancellationWindowMinutes ?? (await readWindow());
    if (minutes === null) return;
    if (deadlineOf(booking, minutes) <= Date.now()) askLate();
    else setConfirming("usual");
  };
  const cancel = async () => {
    if (started.current) return;
    started.current = true;
    onLateHandled();
    setConfirming(null);
    setBusy(true);
    setFailure(null);
    try {
      const response = await cancelBooking(booking.bookingId, undefined, fetcher);
      if (response.status === 204 || alreadyCancelled(problemCode(response.data))) {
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
        onPress={() => void ask()}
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
          deadline !== null && deadline.getTime() <= Date.now() ? askLate() : void cancel()
        }
        onDismiss={() => setConfirming(null)}
        testID="session-cancel-sheet"
        title="¿Cancelar esta reserva?"
        visible={confirming === "usual"}
      />
      <ConfirmationSheet
        alternative={
          offer === null
            ? undefined
            : {
                label: "Ver otras clases de hoy",
                onPress: () => {
                  onLateHandled();
                  setConfirming(null);
                  offer.onOpen(offer.booking);
                },
                testID: "session-late-cancel-move",
              }
        }
        confirmLabel={guest ? "Cancelar y perder mi clase" : "Cancelar y descontar la clase"}
        confirmTestID="session-late-cancel-confirm"
        note={lateNote()}
        smallNote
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
