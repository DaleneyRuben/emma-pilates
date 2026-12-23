import type { AdminPaymentDto } from "@pilates/api-contracts";
import { RowOpener } from "../catalog/catalog-page";

/** Whose sale it is; the keyboard's way into it when it opens something. */
export function PaymentName({
  payment,
  onOpen,
}: {
  payment: AdminPaymentDto;
  onOpen?: () => void;
}) {
  return onOpen === undefined ? (
    <span className="tipo-compacto-500">{payment.clientName}</span>
  ) : (
    <RowOpener label={payment.clientName} onOpen={onOpen} />
  );
}
