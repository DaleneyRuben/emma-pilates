import type { ClientPauseDto } from "@pilates/api-contracts";

// Follow-up 331: the words of a Plan on hold, shared by Inicio (C2, C5), Mi
// plan (C3), the class detail (C6) and «Regulariza tu pago».

/** C5: her new receipt is in review and the Plan stays on hold. */
export const pauseInReviewLine =
  "Te avisamos apenas el estudio lo confirme. Hasta entonces tu plan sigue en pausa.";

/** C6: why the class detail books nothing. */
export const pausedBookingLine = "Tu plan está en pausa: regulariza tu pago para reservar.";

/** Staff's reason, shown verbatim, ends as a sentence. */
export function reasonSentence(reason: string): string {
  const trimmed = reason.trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/** C2: «No pudimos confirmar tu pago: el banco no muestra la transferencia.» */
export function pauseReasonLine(pause: Pick<ClientPauseDto, "reason">): string {
  const sentence = reasonSentence(pause.reason);
  return `No pudimos confirmar tu pago: ${sentence.charAt(0).toLowerCase()}${sentence.slice(1)}`;
}

/** She has a receipt to send: none yet, or the last one was refused. */
export function awaitsReceipt(pause: Pick<ClientPauseDto, "regularization">): boolean {
  return pause.regularization !== "in_review";
}
