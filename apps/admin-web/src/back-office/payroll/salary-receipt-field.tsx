import { useRef, useState } from "react";
import { adminFetch } from "../../api/fetcher";
import { useRequest } from "../../api/use-request";
import {
  checkImage,
  UploadFailure,
  uploadFailureMessage,
  uploadImage,
} from "../../api/upload-image";
import { fieldMessageClass } from "../../components/form/form";
import { IconDisc } from "../../components/ui/icon-disc";
import { Camera, FileText } from "../../components/ui/icons";
import { StatusPill } from "../../components/ui/status-pill";
import { TextLink } from "../../components/ui/text-link";
import { cn } from "../../lib/cn";
import { ReceiptDialog } from "../../payments/receipt-dialog";

/** The receipt the form will save: one just uploaded, or the one attached. */
export type SalaryReceipt =
  | { kind: "attached"; url: string }
  | {
      kind: "uploaded";
      imageAssetId: string;
      previewUrl: string;
      name: string;
    };

type Status =
  | { kind: "idle" }
  | { kind: "uploading" }
  | { kind: "failed"; message: string };

const boxClass =
  "flex items-center rounded-control border border-borde bg-superficie-hundida";

const acceptedTypes = "image/jpeg,image/png,image/webp";

/**
 * AW12 with follow-up 224: the photo of the transfer. It goes through the
 * transfer-receipt upload (ADR-0072, 10 MB, no minimum size) and the Trainer
 * sees it in «Mis pagos». Changing it keeps the old one on record. Finding
 * 112: every payment needs one, so the form's action waits for it.
 */
export function SalaryReceiptField({
  value,
  onChange,
  action,
  toldAtFoot = false,
  hintId,
  onUploadingChange,
}: {
  value: SalaryReceipt | null;
  onChange: (receipt: SalaryReceipt) => void;
  /** What waits for the photo: «guardar» a payment or «aprobar» it. */
  action: "guardar" | "aprobar";
  /** The panel's own foot says where the receipt is seen. */
  toldAtFoot?: boolean;
  /** The hint's id, so the grey button it explains can point at it. */
  hintId: string;
  /** A photo in flight is not the one to send yet (finding 112). */
  onUploadingChange: (uploading: boolean) => void;
}) {
  const input = useRef<HTMLInputElement>(null);
  const request = useRequest();
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [enlarged, setEnlarged] = useState(false);

  const choose = async (file: File) => {
    setStatus({ kind: "uploading" });
    onUploadingChange(true);
    const previewUrl = URL.createObjectURL(file);
    try {
      const refusal = checkImage("transfer_receipt", {
        mediaType: file.type,
        byteSize: file.size,
        width: Number.POSITIVE_INFINITY,
        height: Number.POSITIVE_INFINITY,
      });
      if (refusal !== null) throw new UploadFailure(refusal);
      const imageAssetId = await request(() =>
        uploadImage(file, "transfer_receipt", adminFetch),
      );
      onChange({ kind: "uploaded", imageAssetId, previewUrl, name: file.name });
      setStatus({ kind: "idle" });
      onUploadingChange(false);
    } catch (error) {
      onUploadingChange(false);
      URL.revokeObjectURL(previewUrl);
      setStatus({
        kind: "failed",
        message: uploadFailureMessage(error, "transfer_receipt"),
      });
    }
  };

  const shown =
    value === null
      ? null
      : value.kind === "attached"
        ? value.url
        : value.previewUrl;

  // RW-sueldos-pagar-subiendo: nothing under it once a file is on its way;
  // the paying panel says at its foot where the receipt is seen.
  const hint =
    status.kind === "uploading"
      ? null
      : value === null
        ? `Sin comprobante no se puede ${action} el pago. JPG, PNG o WebP, hasta 10 MB.`
        : value.kind === "attached"
          ? "Cambiarlo guarda el anterior en el registro."
          : toldAtFoot
            ? null
            : "Lo ve en su app, en Mis pagos.";

  return (
    <div className="flex flex-col gap-1.5 text-texto">
      <span className="flex items-center gap-2">
        <span className="tipo-compacto-500">Comprobante</span>
        <StatusPill tone="neutral">Obligatorio</StatusPill>
      </span>
      <input
        ref={input}
        type="file"
        accept={acceptedTypes}
        aria-label="Archivo del comprobante"
        className="sr-only"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = "";
          if (file !== undefined) void choose(file);
        }}
      />
      {status.kind === "uploading" ? (
        <p
          role="status"
          className={cn(boxClass, "gap-2.5 p-3.5 tipo-compacto-500")}
        >
          <span
            aria-hidden="true"
            className="size-[18px] animate-spin rounded-full border-2 border-borde border-t-primario"
          />
          Subiendo el comprobante…
        </p>
      ) : shown === null ? (
        <button
          type="button"
          aria-describedby={hintId}
          onClick={() => input.current?.click()}
          className={cn(
            "flex min-h-16 items-center justify-center gap-2 rounded-control border-[1.5px] border-dashed bg-superficie-hundida tipo-compacto-500 hover:border-primario focus-visible:shadow-foco",
            status.kind === "failed" ? "border-peligro" : "border-borde-fuerte",
          )}
        >
          <Camera size={20} aria-hidden="true" />
          Subir foto del comprobante
        </button>
      ) : (
        <div className={cn(boxClass, "gap-2.5 px-3 py-2.5")}>
          <IconDisc className="size-9">
            <FileText size={18} aria-hidden="true" />
          </IconDisc>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="tipo-compacto-500">Comprobante adjunto</span>
            {value?.kind === "uploaded" ? (
              <span className="tipo-secundario break-words">{value.name}</span>
            ) : null}
          </span>
          <TextLink className="px-2" onClick={() => setEnlarged(true)}>
            Ver
          </TextLink>
          <TextLink className="px-2" onClick={() => input.current?.click()}>
            Cambiar
          </TextLink>
          <ReceiptDialog
            open={enlarged}
            onOpenChange={setEnlarged}
            src={shown}
            alt="Comprobante del pago, ampliado"
            caption="Comprobante del pago"
          />
        </div>
      )}
      {status.kind === "failed" ? (
        <p role="alert" className={fieldMessageClass}>
          {status.message}
        </p>
      ) : hint === null ? null : (
        <p id={hintId} className="tipo-secundario text-texto">
          {hint}
        </p>
      )}
    </div>
  );
}
