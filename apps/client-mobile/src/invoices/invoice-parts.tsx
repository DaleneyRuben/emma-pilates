import { formatListDate, type ClientInvoiceDto } from "@pilates/api-contracts";
import { StatePill } from "@pilates/mobile-core";

/** «jue 5 nov», the day she paid, in Bolivia (FIX-090's list date). */
export const invoiceDate = (instant: string): string => formatListDate(instant);

export const invoiceStateLabel = (invoice: ClientInvoiceDto): string =>
  invoice.voided ? "Pago anulado" : invoice.state === "ready" ? "Lista" : "En preparación";

/**
 * Redesign C17: «Lista» and «En preparación» as neutral outline labels; a
 * voided sale is the exception, outlined in Destructivo.
 */
export function InvoiceState({ invoice }: { invoice: ClientInvoiceDto }) {
  return (
    <StatePill tone={invoice.voided ? "danger" : "outline"}>{invoiceStateLabel(invoice)}</StatePill>
  );
}
