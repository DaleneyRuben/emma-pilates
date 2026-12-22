import { useState } from "react";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { InlineError } from "../components/ui/inline-error";
import { TextLink } from "../components/ui/text-link";
import { removalProblem } from "./booking-problems";
import { useRemoveBooking } from "./session-roster-queries";

// W1 (Editar clase A): «Quitar» on a booked Client, asked first; the backend
// keeps the cancellation window, so a refusal is explained in the dialog.
export function RemoveBookingAction({
  sessionId,
  branchId,
  bookingId,
  clientName,
  onRemoved,
}: {
  sessionId: string;
  branchId: string;
  bookingId: string;
  clientName: string;
  onRemoved: (notice: string) => void;
}) {
  const remove = useRemoveBooking(sessionId, branchId);
  const [open, setOpen] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);

  const confirm = async () => {
    setFailure(null);
    try {
      await remove.mutateAsync(bookingId);
      setOpen(false);
      onRemoved(`Quitamos a ${clientName} de la clase.`);
    } catch (error) {
      setFailure(removalProblem(error));
    }
  };

  return (
    <>
      <TextLink
        danger
        aria-label={`Quitar a ${clientName}`}
        onClick={() => {
          setFailure(null);
          setOpen(true);
        }}
      >
        Quitar
      </TextLink>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`¿Quitar a ${clientName} de esta clase?`}
        confirmLabel="Quitar"
        busy={remove.isPending}
        onConfirm={() => void confirm()}
      >
        <p>
          La clase vuelve a su plan y, si hay lista de espera, entra la primera.
        </p>
        {failure === null ? null : <InlineError>{failure}</InlineError>}
      </ConfirmDialog>
    </>
  );
}
