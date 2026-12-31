import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { openingConsequence } from "./opening-date-words";
import { openingDayLabel } from "./studio-rules-format";

/** V04-5: «¿Abrir el mar 18 ene 2028?», before saving an unusual date. */
export function OpeningDateQuestion({
  date,
  plans,
  busy,
  onDismiss,
  onConfirm,
}: {
  date: string;
  plans: number | null;
  busy: boolean;
  onDismiss: () => void;
  onConfirm: () => void;
}) {
  return (
    <ConfirmDialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onDismiss();
      }}
      title={`¿Abrir el ${openingDayLabel(date)}?`}
      confirmLabel="Sí, guardar la fecha"
      tone="primary"
      busy={busy}
      onConfirm={onConfirm}
    >
      <p>{openingConsequence(date, plans)}</p>
    </ConfirmDialog>
  );
}
