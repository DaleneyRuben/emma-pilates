import { useState } from "react";

import { InvoiceDataSheet } from "./invoice-data-sheet";
import { InvoiceRow } from "./invoice-row";
import type { usePaymentInvoice } from "./use-payment-invoice";

/**
 * The «Factura» row of one payment and the sheet with her data (C10b, C10y,
 * C10z), the same for a Plan and for a paid Evaluation (audit V09-22).
 */
export function PaymentInvoice({ invoice }: { invoice: ReturnType<typeof usePaymentInvoice> }) {
  const [editing, setEditing] = useState(false);
  const { choice } = invoice;
  return (
    <>
      <InvoiceRow
        invoiceData={choice.data}
        onEdit={() => setEditing(true)}
        onToggle={() =>
          choice.on ? invoice.turnOff() : choice.data === null ? setEditing(true) : invoice.turnOn()
        }
        skipped={invoice.skipped}
        wantsInvoice={choice.on}
      />
      {editing ? (
        <InvoiceDataSheet
          confirmLabel="Usar en este pago"
          initial={invoice.prefill}
          initialSwitch
          onConfirm={(data, keep) => {
            if (data !== null) invoice.use(data, keep);
            setEditing(false);
          }}
          onDismiss={() => setEditing(false)}
          requireData
          switchLabel="Guardar para próximos pagos"
          visible
        />
      ) : null}
    </>
  );
}
