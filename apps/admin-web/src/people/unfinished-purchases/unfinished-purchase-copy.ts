import {
  formatListDate,
  type UnfinishedPurchaseDto,
} from "@pilates/api-contracts";
import { addDays, boliviaParts } from "../../lib/bolivia-time";
import { isCompletePhone } from "../../lib/complete-phone";
import { firstNameOf } from "../clients/health-pause/health-pause-copy";
import { whatsAppHref } from "../contact-alerts/contact-alert-copy";

export const compras = (count: number): string =>
  `${count} ${count === 1 ? "compra" : "compras"}`;

const dayWords = (date: string, today: string): string => {
  if (date === today) return "hoy";
  if (date === addDays(today, 1)) return "mañana";
  if (date === addDays(today, -1)) return "ayer";
  return `el ${formatListDate(date)}`;
};

/** «Su compra se cierra hoy a las 19:35», «Su compra se cerró ayer a las…». */
export const deadlineLine = (
  purchase: Pick<UnfinishedPurchaseDto, "expiresAt" | "open" | "contactable">,
  now: Date = new Date(),
): string => {
  const deadline = boliviaParts(purchase.expiresAt);
  const when = `${dayWords(deadline.date, boliviaParts(now).date)} a las ${deadline.time}`;
  if (!purchase.open) return `Su compra se cerró ${when}`;
  return purchase.contactable
    ? `Su compra se cierra ${when}`
    : `Su compra se cierra ${when}. Escríbele después de esa hora.`;
};

const messageFor = (
  purchase: Pick<
    UnfinishedPurchaseDto,
    "name" | "classAllowance" | "hasReceipt" | "open"
  >,
): string => {
  const name = firstNameOf(purchase.name);
  if (purchase.hasReceipt && !purchase.open) {
    return `Hola, ${name}. Tu compra se cerró antes de que enviaras tu comprobante. ¿Ya pagaste? Escríbeme y lo resolvemos.`;
  }
  return purchase.hasReceipt
    ? `Hola, ${name}. Falta enviar tu comprobante. Abre tu compra, elige la foto otra vez y toca “Enviar comprobante”. ¿Te ayudo?`
    : `Hola, ${name}. ¿Te ayudo con tu plan de ${purchase.classAllowance} clases? Puedes comprarlo en la app o pagarlo en el estudio.`;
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
    : `${href}?text=${encodeURIComponent(messageFor(purchase))}`;
};
