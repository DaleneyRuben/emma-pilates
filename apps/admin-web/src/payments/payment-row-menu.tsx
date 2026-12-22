import type { AdminPaymentDto } from "@pilates/api-contracts";
import { useState } from "react";
import { RowMenu } from "../components/ui/row-menu";
import { paymentActions } from "./payment-actions";
import { VoidSaleDialog } from "./void-sale-dialog";

/** FIX-091 (W4 B): a Payment row's secondary actions behind «⋯». */
export function PaymentRowMenu({
  payment,
  onOpen,
}: {
  payment: AdminPaymentDto;
  onOpen: () => void;
}) {
  const [voiding, setVoiding] = useState(false);
  return (
    <>
      <RowMenu
        label={`Acciones de ${payment.clientName}`}
        items={paymentActions(payment).map(({ kind, ...action }) => ({
          ...action,
          onSelect: kind === "void" ? () => setVoiding(true) : onOpen,
        }))}
      />
      {voiding ? (
        // React events cross the dialog's portal: keep its clicks off the
        // row, whose click opens the payment's panel.
        <div className="contents" onClick={(event) => event.stopPropagation()}>
          <VoidSaleDialog
            paymentId={payment.id}
            clientName={payment.clientName}
            open
            onOpenChange={setVoiding}
          />
        </div>
      ) : null}
    </>
  );
}
