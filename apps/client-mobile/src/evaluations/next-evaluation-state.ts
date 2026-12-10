import type { ClientEvaluationDto } from "@pilates/api-contracts";
import { formatBolivianos } from "@pilates/mobile-core";

import { paidEvaluationLabel } from "./evaluation-format";

export type CardState = {
  chip: string;
  /** The aviso under the card, or null when the card says it all (round 2). */
  line: string | null;
  released: boolean;
  canCancel: boolean;
  canMove: boolean;
  needsReceipt: boolean;
};

/**
 * What the card says and offers for one booked Evaluation (follow-up 264 §1).
 * `cancelWindow` is the studio's Cancellation Window as copy («2 h 30», BG-1);
 * null while unknown, which leaves the deadline line out.
 */
export function nextEvaluationState(
  evaluation: ClientEvaluationDto,
  shownAt: number,
  cancelWindow: string | null,
): CardState {
  // The server's flags are a snapshot; the window is judged again here.
  const open = new Date(evaluation.cancellableUntil).getTime() > shownAt;
  const amount = formatBolivianos(evaluation.priceCentavos);
  const until = (verb: string) =>
    cancelWindow === null ? null : `Puedes ${verb} hasta ${cancelWindow} antes.`;
  const base = {
    canCancel: false,
    canMove: false,
    needsReceipt: false,
    released: false,
  };
  if (evaluation.slotReleased === true) {
    return {
      ...base,
      chip: "El estudio liberó tu turno",
      line: `Tu pago de ${amount} sigue vigente.`,
      released: true,
    };
  }
  if (evaluation.included) {
    const canCancel = evaluation.cancellable && open;
    return {
      ...base,
      canCancel,
      chip: "Gratis con tu plan",
      line: canCancel ? until("cancelarla") : "Ya no se puede cancelar.",
    };
  }
  // Finding 64: the server says what a paid one allows; with the transfer in
  // review she may move it and, while the studio has not confirmed, cancel it.
  const canMove = evaluation.reschedulable === true && open;
  const canCancel = evaluation.cancellable && open;
  const needsReceipt = evaluation.receiptUploadable === true && open;
  const chip = paidEvaluationLabel(evaluation.paymentState);
  // C13c, C13e, C13h (round 2): while the receipt is missing, in review or
  // rejected, the state and the action say it; no aviso under the card.
  const line =
    needsReceipt || evaluation.paymentState === "pending" || evaluation.paymentState === "rejected"
      ? null
      : canMove
        ? until("reprogramarla")
        : canCancel
          ? until("cancelarla")
          : "Ya no se puede reprogramar.";
  return { ...base, canCancel, canMove, chip, line, needsReceipt };
}
