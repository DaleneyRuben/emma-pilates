import type { AssistantClientBookingDto } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  ConfirmationSheet,
  formatCancellationWindow,
  formatSessionDate,
  formatTimeRange,
  IconRow,
  IconRowGroup,
  Text,
} from "@pilates/mobile-core";

/** A booking to cancel, and whether it is inside the Cancellation Window. */
export type CancelChoice = {
  item: AssistantClientBookingDto;
  late: boolean;
  windowMinutes: number;
};

/** «Mat Pilates · Hoy, 18:00» or «Mat Pilates · Lunes 30 de noviembre, 09:00». */
function classLine(item: AssistantClientBookingDto): string {
  const today = boliviaCivilDate(new Date(item.startsAt)) === boliviaCivilDate(new Date());
  const day = today ? "Hoy" : formatSessionDate(item.startsAt);
  const start = formatTimeRange(item.startsAt, item.endsAt).split(" – ")[0];
  return `${item.classTypeName} · ${day}, ${start}`;
}

/**
 * Staff usability 3.2: the question before cancelling a Client's booking.
 * Outside the window the class goes back to her plan (E-R08); inside it the
 * class is spent, said in the line and on the destructivo button (E-R13).
 */
export function CancelBookingSheet({
  busy,
  choice,
  clientName,
  onConfirm,
  onDismiss,
}: {
  busy: boolean;
  choice: CancelChoice | null;
  clientName: string;
  onConfirm: () => void;
  onDismiss: () => void;
}) {
  const late = choice?.late === true;
  return (
    <ConfirmationSheet
      busy={busy}
      confirmLabel={late ? "Sí, cancelar y descontar la clase" : "Sí, cancelar la reserva"}
      onConfirm={onConfirm}
      onDismiss={onDismiss}
      testID="assistant-cancel-booking-sheet"
      title={`¿Cancelar esta reserva de ${clientName}?`}
      visible={choice !== null}
    >
      {choice === null ? null : (
        <>
          {/* The board's order: the line that adds a fact, then the class. */}
          <Text variant="cuerpo">
            {late
              ? `Faltan menos de ${formatCancellationWindow(choice.windowMinutes)} para la clase.`
              : "La clase vuelve a su plan."}
          </Text>
          <IconRowGroup>
            <IconRow icon="calendar" label={classLine(choice.item)} />
          </IconRowGroup>
        </>
      )}
    </ConfirmationSheet>
  );
}
