import {
  formatDeadline,
  unfinishedPurchaseMessage,
  type UnfinishedPurchaseDto,
} from "@pilates/api-contracts";
import { isCompletePhone } from "../../lib/complete-phone";
import { whatsAppHref } from "../contact-alerts/contact-alert-copy";

export const compras = (count: number): string =>
  `${count} ${count === 1 ? "compra" : "compras"}`;

/** «Su compra se cierra hoy a las 19:35», «Su compra se cerró ayer a las…». */
export const deadlineLine = (
  purchase: Pick<UnfinishedPurchaseDto, "expiresAt" | "open" | "contactable">,
  now: Date = new Date(),
): string => {
  const when = formatDeadline(purchase.expiresAt, now);
  if (!purchase.open) return `Su compra se cerró ${when}`;
  return purchase.contactable
    ? `Su compra se cierra ${when}`
    : `Su compra se cierra ${when}. Escríbele después de esa hora.`;
};

/** WhatsApp with the message written, once it is time to write to her. */
export const purchaseWhatsAppHref = (
  purchase: Pick<
    UnfinishedPurchaseDto,
    "name" | "phone" | "classAllowance" | "hasReceipt" | "open" | "contactable"
  >,
): string | null => {
  if (
    !purchase.contactable ||
    purchase.phone === null ||
    !isCompletePhone(purchase.phone)
  ) {
    return null;
  }
  const href = whatsAppHref(purchase.phone);
  return href === null
    ? null
    : `${href}?text=${encodeURIComponent(unfinishedPurchaseMessage(purchase))}`;
};
