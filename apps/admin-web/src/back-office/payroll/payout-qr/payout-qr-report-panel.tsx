import { useId, useState } from "react";
import { Button } from "../../../components/ui/button";
import { X } from "../../../components/ui/icons";
import { closeButtonClass } from "../../../components/ui/sheet";
import { cn } from "../../../lib/cn";
import { InlineError } from "../../../components/ui/inline-error";
import { Label } from "../../../components/ui/label";
import { Textarea } from "../../../components/ui/textarea";

export const problemReasonMaxLength = 140;

/**
 * RW-sueldos-qr-avisar (owner, 2026-11-28): inside the QR card, Administration
 * tells the person her QR has a problem, with an optional reason.
 */
export function PayoutQrReportPanel({
  busy,
  failed,
  firstName,
  onCancel,
  onSend,
}: {
  busy: boolean;
  failed: boolean;
  firstName: string;
  onCancel: () => void;
  onSend: (reason: string) => void;
}) {
  const [reason, setReason] = useState("");
  const id = useId();
  return (
    <div className="flex flex-col gap-2.5 text-texto">
      <div className="flex items-center gap-2">
        <h4 className="min-w-0 flex-1 tipo-titulo-fila">
          {`Avisar a ${firstName} que su QR tiene un problema`}
        </h4>
        <button
          type="button"
          aria-label="Cerrar el aviso"
          disabled={busy}
          onClick={onCancel}
          className={cn(closeButtonClass, "-mr-2.5 shrink-0")}
        >
          <X size={22} aria-hidden="true" />
        </button>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={id}>
          ¿Qué problema tiene?{" "}
          <span className="tipo-secundario">· Opcional</span>
        </Label>
        <Textarea
          id={id}
          maxLength={problemReasonMaxLength}
          onChange={(event) => setReason(event.target.value)}
          value={reason}
        />
        <div className="flex justify-between gap-3 tipo-secundario text-texto">
          <span>Ej.: no se puede leer, la cuenta ya no existe.</span>
          <span className="whitespace-nowrap">{`${reason.length} / ${problemReasonMaxLength}`}</span>
        </div>
      </div>
      <span className="tipo-secundario text-texto">
        Le llega una notificación y lo ve en Mi QR de cobro. Hasta que suba uno
        nuevo, no mostramos este QR.
      </span>
      {failed ? (
        <InlineError>No pudimos avisarle. Inténtalo de nuevo.</InlineError>
      ) : null}
      <Button
        variant="neutral"
        size="sm"
        className="self-start"
        disabled={busy}
        onClick={() => onSend(reason)}
      >
        {`Avisar a ${firstName}`}
      </Button>
    </div>
  );
}
