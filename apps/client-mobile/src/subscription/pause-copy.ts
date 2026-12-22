import type { ClientPauseDto } from "@pilates/api-contracts";

// Follow-up 331: the words of a Plan on hold, shared by Inicio (C2, C5), Mi
// plan (C3), the class detail (C6) and «Regulariza tu pago».

/** Follow-up 346: the held Plan's label on Perfil; its days keep running, so never «en pausa». */
export const heldPlanLabel = "Pago por regularizar";

/** Follow-up 347, rule 46: while a pause of either kind runs, on Mi plan and Perfil. */
export const pausedPlanLabel = "En pausa";

/** C5: her new receipt is in review and the Plan stays on hold. */
export const pauseInReviewLine =
  "Te avisamos apenas el estudio lo confirme. Hasta entonces no puedes reservar.";

/** C6: why the class detail books nothing. */
export const pausedBookingLine = "Regulariza tu pago para reservar.";

/** Staff's reason, shown verbatim, ends as a sentence. */
export function reasonSentence(reason: string): string {
  const trimmed = reason.trim();
  return /[.!?]$/.test(trimmed) ? trimmed : `${trimmed}.`;
}

/**
 * C2: «No pudimos confirmar tu pago: El banco no muestra la transferencia.»
 * The reason keeps the case staff typed, so its acronyms stay intact.
 */
export function pauseReasonLine(pause: Pick<ClientPauseDto, "reason">): string {
  return `No pudimos confirmar tu pago: ${reasonSentence(pause.reason)}`;
}

/** She has a receipt to send: none yet, or the last one was refused. */
export function awaitsReceipt(pause: Pick<ClientPauseDto, "regularization">): boolean {
  return pause.regularization !== "in_review";
}
