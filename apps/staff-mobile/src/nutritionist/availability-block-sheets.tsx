import { formatListDate } from "@pilates/api-contracts";
import { ConfirmationSheet, Text } from "@pilates/mobile-core";

import { keptLine } from "./availability-block-form-parts";

export type Confirmation = "replace" | "end";

// «¿Aplicar el cambio?» / «¿Quitar este horario?» before a block with
// booked Evaluations is replaced or ended.
export function BlockChangeSheet({
  confirming,
  effectiveFrom,
  booked,
  busy,
  onApply,
  onRemove,
  onClose,
}: {
  confirming: Confirmation | null;
  effectiveFrom: string;
  booked: number;
  busy: boolean;
  onApply: () => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const ending = confirming === "end";
  return (
    <ConfirmationSheet
      busy={busy}
      confirmLabel={ending ? "Sí, quitar horario" : "Sí, aplicar cambio"}
      // The form's own outline says «Quitar horario» too (E-N08); Maestro taps this one by id.
      confirmTestID="block-change-confirm"
      note={`${ending ? "Quitar" : "Aplicar"} desde el ${formatListDate(effectiveFrom)}.`}
      onConfirm={ending ? onRemove : onApply}
      onDismiss={onClose}
      testID="block-change-sheet"
      title={ending ? "¿Quitar este horario?" : "¿Aplicar el cambio?"}
      tone={ending ? "destructive" : "primary"}
      visible={confirming !== null}
    >
      {booked > 0 ? <Text variant="cuerpo">{keptLine(booked)}</Text> : null}
    </ConfirmationSheet>
  );
}
