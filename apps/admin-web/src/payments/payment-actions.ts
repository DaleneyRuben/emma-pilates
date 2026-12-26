import type { AdminPaymentDto } from "@pilates/api-contracts";
import { Eye, FileText, Upload, X, type Icon } from "../components/ui/icons";
import { hasInvoice } from "./payment-text";

export type PaymentAction = {
  kind: "review" | "invoice" | "void";
  label: string;
  icon: Icon;
  danger?: boolean;
};

/** A sale whose invoice still has to be uploaded (FIX-044). */
const canUploadInvoice = (payment: AdminPaymentDto) =>
  payment.state === "confirmed" &&
  payment.invoiceData !== null &&
  payment.invoiceFile === null;

/**
 * FIX-091 (W4 B): what can be done with a Payment: review the receipt of a
 * transfer, upload or see the invoice (both open its panel), and «Anular
 * venta» on a confirmed Plan sale. The table's «⋯» and the phone's sheet
 * offer the same.
 */
export function paymentActions(payment: AdminPaymentDto): PaymentAction[] {
  const actions: PaymentAction[] = [];
  if (payment.state === "pending") {
    actions.push({ kind: "review", label: "Revisar comprobante", icon: Eye });
  } else if (canUploadInvoice(payment)) {
    actions.push({ kind: "invoice", label: "Subir factura", icon: Upload });
  } else if (hasInvoice(payment)) {
    actions.push({ kind: "invoice", label: "Ver factura", icon: FileText });
  }
  if (payment.state === "confirmed" && payment.kind !== "evaluation") {
    actions.push({
      kind: "void",
      label: "Anular venta",
      icon: X,
      danger: true,
    });
  }
  return actions;
}
