import { Facts } from "../components/ui/facts";
import { formatDateTime } from "@pilates/api-contracts";
import type {
  StaffInvoiceDto,
  StaffInvoiceFileDto,
} from "@pilates/api-contracts";
import { Download, FileText, Upload } from "../components/ui/icons";
import { useState } from "react";
import { Button, buttonVariants } from "../components/ui/button";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import { IconDisc } from "../components/ui/icon-disc";
import { InlineError } from "../components/ui/inline-error";
import { TextLink } from "../components/ui/text-link";
import { invoiceFileUrl, useRemoveInvoice } from "./invoice-queries";

const sizeFormat = new Intl.NumberFormat("es-BO", {
  maximumFractionDigits: 0,
});

const sizeOf = (bytes: number) =>
  bytes >= 1024 * 1024
    ? `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} MB`
    : `${sizeFormat.format(Math.max(1, Math.round(bytes / 1024)))} KB`;

const kindOf = (mediaType: StaffInvoiceFileDto["mediaType"]) =>
  mediaType === "application/pdf" ? "PDF" : "Foto";

// W1's «Emitida» card: the file, who uploaded it, and its three actions.
export function InvoiceFileCard({
  invoice,
  file,
  onReplace,
}: {
  invoice: StaffInvoiceDto;
  file: StaffInvoiceFileDto;
  /** Absent when no new file may be attached (a voided sale, no data). */
  onReplace?: () => void;
}) {
  const [asking, setAsking] = useState(false);
  const remove = useRemoveInvoice(invoice.paymentId);
  const firstName = invoice.clientName.split(" ")[0];

  return (
    <>
      <section
        aria-label="Archivo de la factura"
        className="flex flex-col gap-2.5 rounded-tarjeta border border-borde bg-superficie p-3.5 text-texto"
      >
        <div className="flex items-center gap-3">
          <IconDisc className="size-11">
            <FileText size={22} aria-hidden="true" />
          </IconDisc>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="tipo-compacto-500 break-words">
              {file.fileName}
            </span>
            <span className="tipo-secundario">
              <Facts>{`${kindOf(file.mediaType)} · ${sizeOf(file.byteSize)} · subida por ${file.uploadedByName} · ${formatDateTime(file.uploadedAt)}`}</Facts>
            </span>
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={invoiceFileUrl(invoice.paymentId)}
            download={file.fileName}
            aria-label="Descargar factura"
            className={buttonVariants({ variant: "secondary", size: "sm" })}
          >
            <Download aria-hidden="true" />
            Descargar
          </a>
          {onReplace === undefined ? null : (
            <Button variant="secondary" size="sm" onClick={onReplace}>
              <Upload aria-hidden="true" />
              Reemplazar
            </Button>
          )}
          {/* Owner, 2026-11-05: a voided sale's invoice stays with the Client. */}
          {invoice.voided ? null : (
            <TextLink
              danger
              className="max-md:-mb-3.5 max-md:basis-full"
              onClick={() => setAsking(true)}
            >
              Quitar factura
            </TextLink>
          )}
        </div>
      </section>
      {remove.isError ? (
        <InlineError>
          No pudimos quitar la factura. Inténtalo de nuevo.
        </InlineError>
      ) : null}
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="¿Quitar la factura?"
        confirmLabel="Quitar factura"
        busy={remove.isPending}
        onConfirm={() =>
          remove.mutate(undefined, { onSettled: () => setAsking(false) })
        }
      >
        <p>
          {`${firstName} dejará de verla en Mis facturas y el pago vuelve a quedar por emitir. Queda registrado quién la quitó.`}
        </p>
      </ConfirmDialog>
    </>
  );
}
