import { formatDateTime } from "@pilates/api-contracts";
import type { AdminPaymentDto } from "@pilates/api-contracts";
import { methodLabels } from "./payments-csv";

/**
 * Every sale opens its invoice, also to read that the Client did not ask for
 * one (3-A5-05). A rejected transfer is no sale: its invoice never comes,
 * whatever she asked for (3-A5-01).
 */
export const hasInvoice = (row: AdminPaymentDto) =>
  row.state === "confirmed" || row.state === "voided";

/** A transfer to review, or a sale whose invoice is here. */
export const canOpenPayment = (row: AdminPaymentDto) =>
  row.state === "pending" || hasInvoice(row);

/** «8 clases · Plan · QR», «Evaluación nutricional · Efectivo». */
export const saleLine = (row: AdminPaymentDto) =>
  [
    row.planName,
    ...(row.kind === "evaluation" ? [] : ["Plan"]),
    methodLabels[row.method],
  ].join(" · ");

export const dateOf = (row: AdminPaymentDto) =>
  formatDateTime(row.decidedAt ?? row.submittedAt);

// Por revisar/Confirmado/Rechazado, never the glossary's avoided
// "pendiente/completado" pair (booking/CONTEXT.md, Payment). FIX-091 (W4 B):
// a transfer waiting reads «Por revisar», like Pagos' chip.
export const stateLabels = {
  pending: "Por revisar",
  confirmed: "Confirmado",
  rejected: "Rechazado",
  voided: "Anulado",
} as const;

/** Where the invoice stands; its data and file are in the sale's panel. */
export const invoiceLabel = (row: AdminPaymentDto): string => {
  if (row.state === "pending") return "—";
  if (row.invoiceIssued !== null) {
    return row.invoiceFile === null ? "Emitida · sin archivo" : "Emitida";
  }
  return row.invoiceData !== null && row.state === "confirmed"
    ? "Por emitir"
    : "Sin factura";
};
