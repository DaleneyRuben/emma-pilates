import { rescheduleEvaluation, type EvaluationSlotDto } from "@pilates/api-contracts";

/** C13v3: the closed refusal names the studio's window (BG-1) when known. */
export const rescheduleClosedMessage = (cancelWindow: string | null): string =>
  cancelWindow === null
    ? "Ese horario ya cerró."
    : `Ese horario ya cerró: se puede reprogramar hasta ${cancelWindow} antes.`;

export const rescheduleFailure = (body: unknown, cancelWindow: string | null): string => {
  const code =
    typeof body === "object" && body !== null ? (body as { code?: unknown }).code : undefined;
  const problems: Record<string, string> = {
    evaluation_slot_unavailable: "Ese horario ya no está disponible.",
    evaluation_reschedule_closed: rescheduleClosedMessage(cancelWindow),
    evaluation_paid_not_cancellable: "Esta evaluación ya está pagada. Puedes reprogramarla.",
  };
  return (
    (typeof code === "string" ? problems[code] : undefined) ??
    "No pudimos reprogramar la evaluación. Inténtalo de nuevo."
  );
};

export const moveEvaluation = (
  evaluationId: string,
  slot: EvaluationSlotDto,
  idempotencyKey: string,
  fetcher: typeof globalThis.fetch,
) =>
  rescheduleEvaluation(
    evaluationId,
    { slotId: slot.id },
    { headers: { "idempotency-key": idempotencyKey } },
    fetcher,
  );
