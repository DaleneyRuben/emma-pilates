import { formatStartTime } from "@pilates/mobile-core";

import { classDayWord } from "./next-class-hero";

/** Until when a cancellation returns the class: the class's start minus the studio's window. */
export function planReturnEnd(startsAt: string, windowMinutes: number): Date {
  return new Date(new Date(startsAt).getTime() - windowMinutes * 60_000);
}

/**
 * AFT-016 (owner, 2026-12-16): with a paid Plan a cancellation returns the
 * class to it; a guest or a client without a Plan only reads until when she
 * may cancel. Never «gratis» (OQ-1).
 */
export function cancelUntilLead(paidPlan: boolean): string {
  return paidPlan ? "Cancela y vuelve a tu plan hasta" : "Puedes cancelar hasta";
}

/**
 * Idea 18 (owner, 2026-12-23): what a cancel costs past that limit. True for
 * every Subscription, Courtesy Access included: a late cancel never returns
 * the class (ADR-0016), and there is no unlimited Plan.
 */
export function lateCancelCost(guest: boolean): string {
  return guest ? "Si cancelas, pierdes tu clase de invitada" : "Si cancelas, se descuenta la clase";
}

/**
 * Kit C05's line on the next booking, worded as M12 (ADR-0016) says it:
 * «Cancela y vuelve a tu plan hasta lun 30 · 06:30», or «hasta mañana · 10:30»
 * as the card's eyebrow says it (audit CD-14, C05j).
 */
export function planReturnLine(
  startsAt: string,
  windowMinutes: number,
  today: string,
  paidPlan = true,
): string {
  const end = planReturnEnd(startsAt, windowMinutes).toISOString();
  return `${cancelUntilLead(paidPlan)} ${classDayWord(end, today)} · ${formatStartTime(end)}`;
}
