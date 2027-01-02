import { Facts } from "../components/ui/facts";
import type { AdminPaymentDto } from "@pilates/api-contracts";
import { useState } from "react";
import { IconDisc } from "../components/ui/icon-disc";
import { ChevronRight } from "../components/ui/icons";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHandle,
  SheetTitle,
} from "../components/ui/sheet";
import { cn } from "../lib/cn";
import { formatBolivianos } from "../lib/money";
import { paymentActions } from "./payment-actions";
import { VoidSaleDialog } from "./void-sale-dialog";

/**
 * RW-pagos-menu-cel: on the phone a sale with more than one thing to do, or
 * only «Anular venta», asks which one in a bottom sheet.
 */
export function PaymentSheet({
  payment,
  onOpenPanel,
  onClose,
}: {
  payment: AdminPaymentDto;
  onOpenPanel: () => void;
  onClose: () => void;
}) {
  const [voiding, setVoiding] = useState(false);
  if (voiding) {
    return (
      <VoidSaleDialog
        paymentId={payment.id}
        clientName={payment.clientName}
        open
        onOpenChange={onClose}
      />
    );
  }
  return (
    <Sheet open onOpenChange={onClose}>
      <SheetContent side="bottom" className="gap-3">
        <SheetHandle />
        <SheetTitle className="pr-10">{payment.clientName}</SheetTitle>
        <SheetDescription className="tipo-cuerpo">
          <Facts>{`${payment.planName} · ${formatBolivianos(payment.amountDueCentavos)}`}</Facts>
        </SheetDescription>
        <ul className="flex flex-col lineas-suaves [--linea-desde:50px] rounded-tarjeta border border-borde px-4">
          {paymentActions(payment).map(
            ({ kind, label, icon: Glyph, danger }) => (
              <li key={kind}>
                <button
                  type="button"
                  onClick={() => {
                    if (kind === "void") {
                      setVoiding(true);
                      return;
                    }
                    onClose();
                    onOpenPanel();
                  }}
                  className={cn(
                    "flex w-full items-center gap-2.5 rounded-[6px] py-2.5 text-left focus-visible:shadow-foco",
                    danger && "text-peligro",
                  )}
                >
                  <IconDisc className={cn(danger && "text-peligro")}>
                    <Glyph size={20} aria-hidden="true" />
                  </IconDisc>
                  <span className="flex-1 tipo-titulo-fila">{label}</span>
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </li>
            ),
          )}
        </ul>
      </SheetContent>
    </Sheet>
  );
}
