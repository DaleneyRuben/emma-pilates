import { Upload } from "../components/ui/icons";
import { useId, useRef, useState, type DragEvent } from "react";
import { isApiError } from "../api/problem";
import {
  checkImage,
  UploadFailure,
  uploadFailureMessage,
} from "../api/upload-image";
import { DropHint } from "../components/form/drop-hint";
import { Button } from "../components/ui/button";
import { InlineError } from "../components/ui/inline-error";
import { cn } from "../lib/cn";
import { useUploadInvoice } from "./invoice-queries";

const accept = "application/pdf,image/jpeg,image/png";

const dropClass =
  "flex flex-col items-center gap-2 rounded-control border-[1.5px] border-dashed border-borde-fuerte bg-superficie-hundida px-4 py-5 text-center";

// The payment changed after the panel opened (another person, or a void).
const conflicts: Record<string, string> = {
  payment_voided: "Este pago fue anulado y ya no recibe factura.",
  payment_not_confirmed: "Este pago todavía no está confirmado.",
  payment_without_invoice_data: "La clienta no pidió factura en este pago.",
};

const isConflict = (error: unknown): boolean =>
  isApiError(error) && conflicts[error.code] !== undefined;

const failureMessage = (error: unknown): string =>
  (isApiError(error) ? conflicts[error.code] : undefined) ??
  uploadFailureMessage(error, "invoice");

const assetOf = (error: unknown): string | undefined =>
  typeof error === "object" && error !== null && "imageAssetId" in error
    ? String((error as { imageAssetId: unknown }).imageAssetId)
    : undefined;

// W1's dropzone, the upload in flight, and its failures (E5's states).
export function InvoiceUploadField({
  paymentId,
  clientName,
  onUploaded,
  onConflict,
}: {
  paymentId: string;
  clientName: string;
  onUploaded: () => void;
  /** The payment changed meanwhile, so it takes no invoice now. */
  onConflict: () => void;
}) {
  const inputId = useId();
  const input = useRef<HTMLInputElement>(null);
  const [refusal, setRefusal] = useState<string | null>(null);
  const [chosen, setChosen] = useState<File | null>(null);
  const upload = useUploadInvoice(paymentId);
  const firstName = clientName.split(" ")[0];

  const send = (file: File, imageAssetId?: string) =>
    upload.mutate(
      { file, imageAssetId },
      {
        onSuccess: onUploaded,
        onError: (error) => {
          if (!isConflict(error)) return;
          onConflict();
          setChosen(null);
        },
      },
    );

  const choose = (file: File | undefined) => {
    if (file === undefined) return;
    upload.reset();
    const refused = checkImage("invoice", {
      mediaType: file.type,
      byteSize: file.size,
      width: 0,
      height: 0,
    });
    if (refused !== null) {
      setChosen(null);
      setRefusal(uploadFailureMessage(new UploadFailure(refused), "invoice"));
      return;
    }
    setRefusal(null);
    setChosen(file);
    send(file);
  };

  const onDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    choose(event.dataTransfer.files[0]);
  };

  return (
    <section className="flex flex-col gap-3 text-texto">
      {upload.isPending || (upload.isError && chosen !== null) ? (
        <div className={cn(dropClass, upload.isError && "border-peligro")}>
          <span className="max-w-full tipo-compacto-500 break-words">
            {chosen?.name}
          </span>
          {upload.isPending ? (
            <span
              role="progressbar"
              aria-label="Subiendo la factura"
              className="h-2 w-full overflow-hidden rounded-full bg-suave"
            >
              <span className="block h-full w-3/5 animate-pulse rounded-full bg-primario" />
            </span>
          ) : (
            <span className="tipo-secundario">No se subió</span>
          )}
        </div>
      ) : (
        <div
          onDragOver={(event) => event.preventDefault()}
          onDrop={onDrop}
          className={cn(
            dropClass,
            (refusal !== null || upload.isError) && "border-peligro",
          )}
        >
          <Upload size={26} aria-hidden="true" />
          <span className="tipo-compacto-500">
            <DropHint mouse="Arrastra aquí la factura o elige un archivo" />
          </span>
          <span className="tipo-secundario">PDF, JPG o PNG, hasta 10 MB</span>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => input.current?.click()}
          >
            <Upload aria-hidden="true" />
            Elegir archivo
          </Button>
          <label htmlFor={inputId} className="sr-only">
            Archivo de la factura
          </label>
          <input
            id={inputId}
            ref={input}
            type="file"
            accept={accept}
            className="sr-only"
            tabIndex={-1}
            onChange={(event) => {
              choose(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>
      )}
      {refusal === null ? null : <InlineError>{refusal}</InlineError>}
      {upload.isError ? (
        <>
          <InlineError>{failureMessage(upload.error)}</InlineError>
          {chosen === null ? null : (
            <div className="flex flex-wrap gap-2.5 *:flex-auto">
              <Button
                variant="secondary"
                onClick={() => {
                  upload.reset();
                  setChosen(null);
                }}
              >
                Elegir otro archivo
              </Button>
              <Button onClick={() => send(chosen, assetOf(upload.error))}>
                Reintentar
              </Button>
            </div>
          )}
        </>
      ) : null}
      {upload.isPending || upload.isError || refusal !== null ? null : (
        <p className="tipo-secundario text-texto">
          {`Al subirla, el pago queda como factura emitida y ${firstName} la ve en su app.`}
        </p>
      )}
    </section>
  );
}
