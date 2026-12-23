import {
  formatDeadline,
  formatNearDay,
  formatTime,
  type FirstClassItemDto,
  type UnfinishedPurchaseDto,
} from "@pilates/api-contracts";

/** The row: «Se cierra hoy a las 19:35», «Se cerró ayer a las 18:20». */
export const purchaseRowLine = (
  purchase: Pick<UnfinishedPurchaseDto, "expiresAt" | "open">,
  now?: Date,
): string =>
  `${purchase.open ? "Se cierra" : "Se cerró"} ${formatDeadline(purchase.expiresAt, now)}`;

/** Her sheet: what she did, and until when she may be waited for. */
export const purchaseSheetLine = (
  purchase: Pick<UnfinishedPurchaseDto, "contactable" | "expiresAt" | "hasReceipt" | "open">,
  now?: Date,
): string => {
  const did = !purchase.hasReceipt
    ? "No subió la foto."
    : purchase.open
      ? "Subió la foto y falta enviarla."
      : "Subió la foto y no la envió.";
  const line = `${did} Su compra ${purchase.open ? "se cierra" : "se cerró"} ${formatDeadline(purchase.expiresAt, now)}.`;
  return purchase.contactable ? line : `${line} Escríbele después de esa hora.`;
};

/** Inicio: «Falta enviar su comprobante · hoy 19:35». */
export const purchaseHomeLine = (
  purchase: Pick<UnfinishedPurchaseDto, "expiresAt" | "open">,
  now?: Date,
): string =>
  `${purchase.open ? "Falta enviar" : "No envió"} su comprobante · ${formatNearDay(purchase.expiresAt, now)} ${formatTime(purchase.expiresAt)}`;

type HomeRow<Alert> =
  | { kind: "purchase"; purchase: UnfinishedPurchaseDto }
  | { kind: "alert"; alert: Alert }
  | { kind: "first-class"; person: FirstClassItemDto };

/** Inicio: who uploaded the photo, the follow-up, the first class, then who did not upload it. */
export const homeOrder = <Alert>(
  purchases: readonly UnfinishedPurchaseDto[],
  alerts: readonly Alert[],
  firstClass: readonly FirstClassItemDto[] = [],
): HomeRow<Alert>[] => {
  const those = (hasReceipt: boolean) =>
    purchases
      .filter((purchase) => purchase.hasReceipt === hasReceipt)
      .map((purchase) => ({ kind: "purchase" as const, purchase }));
  return [
    ...those(true),
    ...alerts.map((alert) => ({ alert, kind: "alert" as const })),
    ...firstClass.map((person) => ({ kind: "first-class" as const, person })),
    ...those(false),
  ];
};
