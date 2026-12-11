/** Decision 5.6 (E-D05): the reasons to reject a transfer, as chips. */
export const rejectReasons = [
  "El monto no coincide",
  "No se ve bien",
  "Comprobante repetido",
  "Otro motivo",
] as const;

export type RejectReason = (typeof rejectReasons)[number];

/**
 * The message each reason fills in for the client to read; she can edit it.
 * «Otro motivo» leaves it to her. The board draws only the amount's message,
 * with the transferred amount the app does not know, so it names the price.
 */
export function rejectMessage(
  reason: RejectReason,
  amount: string,
  kind: "evaluation" | "plan",
): string {
  switch (reason) {
    case "El monto no coincide":
      return `El monto de la transferencia no coincide: ${kind === "evaluation" ? "la evaluación" : "el plan"} cuesta ${amount}. Envía el comprobante del monto completo.`;
    case "No se ve bien":
      return "No se ve bien el comprobante. Envía una foto donde se lean el monto y la fecha.";
    case "Comprobante repetido":
      return "Este comprobante ya se usó en otro pago. Envía el de esta transferencia.";
    case "Otro motivo":
      return "";
  }
}
