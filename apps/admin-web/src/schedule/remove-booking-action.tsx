import { useState } from "react";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { TextLink } from "../components/ui/text-link";
import { formatCancellationWindow } from "../studio-rules/studio-rules-format";
import { isWindowRefusal, removalProblem } from "./booking-problems";
import { useRemoveBooking } from "./session-roster-queries";
import { isInsideWindow } from "./session-seats";

// W1 (Editar clase A): «Quitar» on a booked Client, asked first. List item
// 15, booking ADR-0016: inside the Cancellation Window the class is spent,
// and the question says so. A class that enters it while the question is open
// asks again instead of spending what it promised back.
export function RemoveBookingAction({
  sessionId,
  branchId,
  bookingId,
  clientName,
  startsAt,
  windowMinutes,
  onRemoved,
  onFailure,
}: {
  sessionId: string;
  branchId: string;
  bookingId: string;
  clientName: string;
  startsAt: string;
  /** Undefined until the studio rules answer: «Quitar» waits for them. */
  windowMinutes: number | undefined;
  onRemoved: (notice: string) => void;
  /** Why it stays, told in the panel (RW-horario-quitar-fallo). */
  onFailure: (failure: string | null) => void;
}) {
  const remove = useRemoveBooking(sessionId, branchId);
  const [open, setOpen] = useState(false);
  const [late, setLate] = useState(false);
  const insideNow = () =>
    windowMinutes !== undefined && isInsideWindow(startsAt, windowMinutes);

  const confirm = async () => {
    onFailure(null);
    if (!late && insideNow()) {
      setLate(true);
      return;
    }
    try {
      await remove.mutateAsync({ bookingId, late });
      setOpen(false);
      onRemoved(`Quitamos a ${clientName} de la clase.`);
    } catch (error) {
      if (!late && isWindowRefusal(error)) {
        setLate(true);
        return;
      }
      setOpen(false);
      onFailure(removalProblem(error));
    }
  };

  return (
    <>
      <TextLink
        danger
        aria-label={`Quitar a ${clientName}`}
        disabled={windowMinutes === undefined}
        onClick={() => {
          onFailure(null);
          setLate(insideNow());
          setOpen(true);
        }}
      >
        Quitar
      </TextLink>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={`¿Quitar a ${clientName} de esta clase?`}
        confirmLabel={late ? "Sí, quitar y descontar la clase" : "Quitar"}
        busy={remove.isPending}
        onConfirm={() => void confirm()}
      >
        <p>
          {late && windowMinutes !== undefined
            ? `Faltan menos de ${formatCancellationWindow(windowMinutes)} para la clase.`
            : "La clase vuelve a su plan y, si hay lista de espera, entra la primera."}
        </p>
      </ConfirmDialog>
    </>
  );
}
