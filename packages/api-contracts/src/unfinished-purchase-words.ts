import { formatNearDay, formatTime } from "./display-format";
import type { UnfinishedPurchaseDto } from "./generated/models";

/** «mañana a las 18:20»: when a purchase closes, or closed. */
export const formatDeadline = (expiresAt: string, now?: Date): string =>
  `${formatNearDay(expiresAt, now)} a las ${formatTime(expiresAt)}`;

/** «12 clases», «1 clase». */
export const classCountLabel = (count: number): string =>
  `${count} ${count === 1 ? "clase" : "clases"}`;

/** What the team writes to a Client who did not finish her purchase. */
export const unfinishedPurchaseMessage = (
  purchase: Pick<
    UnfinishedPurchaseDto,
    "name" | "classAllowance" | "hasReceipt" | "open"
  >,
): string => {
  const name = purchase.name.trim().split(/\s+/)[0] ?? purchase.name;
  if (!purchase.hasReceipt) {
    return `Hola, ${name}. ¿Te ayudo con tu plan de ${classCountLabel(purchase.classAllowance)}? Puedes comprarlo en la app o pagarlo en el estudio.`;
  }
  return purchase.open
    ? `Hola, ${name}. Falta enviar tu comprobante. Abre tu compra, elige la foto otra vez y toca “Enviar comprobante”. ¿Te ayudo?`
    : `Hola, ${name}. Tu compra se cerró antes de que enviaras tu comprobante. Si ya pagaste, respóndeme y lo resolvemos.`;
};
