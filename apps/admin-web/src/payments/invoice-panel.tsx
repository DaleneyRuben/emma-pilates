import { formatDateTime } from "@pilates/api-contracts";
import type { AdminPaymentDto, StaffInvoiceDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { isApiError } from "../api/problem";
import { LoadingPayment } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { SidePanelBody } from "../components/panel/side-panel";
import { SummaryBlock, SummaryRow } from "../components/panel/summary-rows";
import { X } from "../components/ui/icons";
import { InlineError } from "../components/ui/inline-error";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { closeButtonClass } from "../components/ui/sheet";
import { StatusPill } from "../components/ui/status-pill";
import { cn } from "../lib/cn";
import { formatBolivianos } from "../lib/money";
import { InvoiceFileCard } from "./invoice-file-card";
import { InvoiceUploadField } from "./invoice-upload-field";
import { paymentInvoiceQueryOptions } from "./invoice-queries";

const methods: Record<StaffInvoiceDto["method"], string> = {
  transfer: "QR",
  cash: "Efectivo",
  credit_only: "Crédito",
  courtesy: "Cortesía",
};

const invoiceState = (invoice: StaffInvoiceDto) =>
  invoice.invoiceIssued === null ? "Por emitir" : "Emitida";

function InvoiceBody({ invoice }: { invoice: StaffInvoiceDto }) {
  const [replacing, setReplacing] = useState(false);
  const data = invoice.invoiceData;
  // RW-pagos-factura-conflicto: voided while its file went up, the field
  // stays to say that the file did not arrive.
  const [conflict, setConflict] = useState(false);
  const canUpload =
    data !== null &&
    (!invoice.voided || conflict) &&
    (invoice.file === null || replacing);

  return (
    <SidePanelBody>
      <SummaryBlock title="Pago">
        <SummaryRow label="Qué compró">{invoice.purchaseLabel}</SummaryRow>
        <SummaryRow label="Monto" figure>
          {formatBolivianos(invoice.amountDueCentavos)}
        </SummaryRow>
        <SummaryRow label="Cómo pagó">{methods[invoice.method]}</SummaryRow>
        {invoice.confirmedAt === null || invoice.voided ? null : (
          <SummaryRow label="Confirmado">
            <span className="tabular">
              {formatDateTime(invoice.confirmedAt)}
            </span>
          </SummaryRow>
        )}
        {invoice.voided ? (
          <SummaryRow label="Estado">Anulado</SummaryRow>
        ) : null}
      </SummaryBlock>
      {invoice.voided && !conflict ? (
        <NeutralNotice icon="info" still>
          Pago anulado
        </NeutralNotice>
      ) : null}
      <SummaryBlock
        title="Factura"
        action={
          replacing ? (
            <button
              type="button"
              aria-label="Volver a la factura actual"
              onClick={() => setReplacing(false)}
              className={cn(closeButtonClass, "-mr-2.5")}
            >
              <X size={22} aria-hidden="true" />
            </button>
          ) : undefined
        }
      >
        {data === null ? (
          <SummaryRow label="Factura">
            <span className="flex flex-col">
              <span>Sin factura</span>
              <span>La clienta no la pidió al pagar.</span>
            </span>
          </SummaryRow>
        ) : (
          <>
            <SummaryRow label="NIT o CI" figure>
              {data.taxId}
            </SummaryRow>
            <SummaryRow label="A nombre de">{data.name}</SummaryRow>
            <SummaryRow label="Estado">{invoiceState(invoice)}</SummaryRow>
          </>
        )}
      </SummaryBlock>
      {invoice.invoiceIssued !== null && invoice.file === null ? (
        <span>
          <StatusPill tone="neutral">Emitida · sin archivo</StatusPill>
        </span>
      ) : null}
      {invoice.file !== null && !replacing ? (
        <InvoiceFileCard
          invoice={invoice}
          file={invoice.file}
          onReplace={
            data !== null && !invoice.voided
              ? () => setReplacing(true)
              : undefined
          }
        />
      ) : null}
      {canUpload ? (
        <InvoiceUploadField
          paymentId={invoice.paymentId}
          clientName={invoice.clientName}
          onUploaded={() => setReplacing(false)}
          onConflict={() => setConflict(true)}
        />
      ) : null}
    </SidePanelBody>
  );
}

// FIX-044 (follow-up 248, W1/W2): a decided payment's panel, where the
// Administrator uploads, replaces or removes the issued invoice.
export function InvoicePanel({ payment }: { payment: AdminPaymentDto }) {
  const invoice = useQuery(paymentInvoiceQueryOptions(payment.id));

  if (invoice.isPending) {
    return (
      <SidePanelBody>
        <LoadingPayment>Cargando el pago…</LoadingPayment>
      </SidePanelBody>
    );
  }
  if (invoice.isError) {
    return (
      <SidePanelBody>
        {isApiError(invoice.error) &&
        invoice.error.code === "payment_not_found" ? (
          <InlineError>
            Este pago ya no existe. Cierra el panel y vuelve a abrir la lista.
          </InlineError>
        ) : (
          <QueryFailure
            error={invoice.error}
            what="el pago"
            onRetry={() => void invoice.refetch()}
          />
        )}
      </SidePanelBody>
    );
  }
  return <InvoiceBody invoice={invoice.data} />;
}
