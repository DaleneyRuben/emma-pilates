import { firstName } from "../notifications/review-notices";

/**
 * Decision 5.1 (E-D04, E-D39, E-D39a): «Confirmar pago» walks the pending
 * payments in Pagos' order. The order is the one first seen; a payment that
 * arrives later joins at the end, and a decided one keeps its place so the
 * count reads «3 de 3», not «2 de 2».
 */
export function mergeQueue(order: readonly string[], ids: readonly string[]): readonly string[] {
  const added = ids.filter((id) => !order.includes(id));
  return added.length === 0 ? order : [...order, ...added];
}

/** «2 de 3 por confirmar»; nothing for a payment outside the queue. */
export function queueEyebrow(order: readonly string[], id: string): string | undefined {
  const index = order.indexOf(id);
  return index === -1 ? undefined : `${index + 1} de ${order.length} por confirmar`;
}

/**
 * The payment to open after `current`: the next one still pending after it,
 * then any skipped before it; `null` at the end of the queue.
 */
export function nextInQueue(
  order: readonly string[],
  current: string,
  pending: readonly string[],
): string | null {
  const index = order.indexOf(current);
  const around = [...order.slice(index + 1), ...order.slice(0, Math.max(index, 0))];
  return around.find((id) => id !== current && pending.includes(id)) ?? null;
}

export type QueueDecision = "confirmed" | "rejected";

/** E-D39's brief notice: «Confirmaste el pago de Sofía». */
export function decidedToast(decision: QueueDecision, clientName: string): string {
  const verb = decision === "confirmed" ? "Confirmaste" : "Rechazaste";
  return `${verb} el pago de ${firstName(clientName) || clientName}`;
}

const payments = (count: number) => (count === 1 ? "1 pago" : `${count} pagos`);

/** E-D39a's notice at the end of the queue: «Confirmaste 3 pagos». */
export function queueDoneToast({ confirmed, rejected }: Record<QueueDecision, number>): string {
  if (rejected === 0) return `Confirmaste ${payments(confirmed)}`;
  if (confirmed === 0) return `Rechazaste ${payments(rejected)}`;
  return `Revisaste ${payments(confirmed + rejected)}`;
}
