import type { EvaluationSlotDto } from "@pilates/api-contracts";
import { ConfirmationSheet, Text } from "@pilates/mobile-core";

import { clockTime, evaluationDate } from "./evaluation-format";

// "jueves 3 de septiembre, 16:00": the sheet reads it mid-sentence.
const turno = (instant: string): string => {
  const date = evaluationDate(instant);
  return `${date.charAt(0).toLowerCase()}${date.slice(1)}, ${clockTime(instant)}`;
};

/**
 * Follow-up 218 §4: before a paid Evaluation moves, the Client sees the old
 * and the new turno and that she does not pay again (C13w); the X moves nothing.
 */
export function RescheduleConfirmSheet({
  busy,
  currentStartsAt,
  onConfirm,
  onDismiss,
  target,
}: {
  busy: boolean;
  currentStartsAt: string | undefined;
  onConfirm: () => void;
  onDismiss: () => void;
  target: EvaluationSlotDto | null;
}) {
  return (
    <ConfirmationSheet
      busy={busy}
      confirmLabel="Sí, mover evaluación"
      onConfirm={onConfirm}
      onDismiss={onDismiss}
      testID="reschedule-evaluation-sheet"
      title="¿Mover tu evaluación?"
      tone="primary"
      visible={target !== null}
    >
      {target !== null ? (
        <>
          {currentStartsAt === undefined ? null : (
            <Text variant="cuerpo">{`Antes: ${turno(currentStartsAt)}`}</Text>
          )}
          {/* The new turno is the sheet's key datum. */}
          <Text variant="titulo-fila">{`Ahora: ${turno(target.startsAt)}`}</Text>
          <Text variant="cuerpo">{`${target.durationMinutes} min · ${target.nutritionistName}`}</Text>
          <Text variant="cuerpo">No pagas de nuevo.</Text>
        </>
      ) : null}
    </ConfirmationSheet>
  );
}
