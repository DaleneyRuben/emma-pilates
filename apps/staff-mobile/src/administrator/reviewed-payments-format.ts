import { type DecidedPaymentDto, formatListDate } from "@pilates/api-contracts";
import { boliviaCivilDate, formatStartTime } from "@pilates/mobile-core";

import { tied } from "../ui/tied";
import { firstName } from "../notifications/review-notices";

export type ReviewedDay = { heading: string; payments: DecidedPaymentDto[] };

/** «1 pago», «3 pagos». */
export const paymentCount = (count: number) => (count === 1 ? "1 pago" : `${count} pagos`);

/**
 * Follow-up 329 «Revisados»: the decided payments by the La Paz day they were
 * decided, as they come (newest first): «Hoy», «Ayer», then «mié 2 dic».
 */
export function groupByDecisionDay(
  payments: readonly DecidedPaymentDto[],
  now: Date,
): ReviewedDay[] {
  const today = boliviaCivilDate(now);
  const yesterday = boliviaCivilDate(new Date(now.getTime() - 24 * 60 * 60_000));
  const days: (ReviewedDay & { civil: string })[] = [];
  for (const payment of payments) {
    const civil = boliviaCivilDate(new Date(payment.decidedAt));
    const last = days.at(-1);
    if (last?.civil === civil) {
      last.payments.push(payment);
      continue;
    }
    const heading = civil === today ? "Hoy" : civil === yesterday ? "Ayer" : formatListDate(civil);
    days.push({ civil, heading, payments: [payment] });
  }
  return days.map(({ heading, payments: listed }) => ({ heading, payments: listed }));
}

const by = (name: string | undefined) => {
  const first = firstName(name ?? null);
  return first === "" ? "" : ` por ${first}`;
};

/**
 * The row's decision line: «Confirmado por Paola · 10:15», «Rechazado por
 * Andrea · 09:40». A sale on hold reads «El dinero no llegó · Andrea · 11:20»
 * (follow-up 331, AFT-013); a voided one says only who voided it, «Anulado
 * por Emma» (E-D02d, decision 5.3).
 */
export function decisionLine(payment: DecidedPaymentDto): string {
  if (payment.outcome === "voided") return `Anulado${by(payment.voidedByName)}`;
  if (payment.paused === true && payment.observedAt !== undefined) {
    const first = firstName(payment.observedByName ?? null);
    const who = [first, formatStartTime(payment.observedAt)].filter((part) => part !== "");
    return `El dinero no llegó · ${tied(who.join(" · "))}`;
  }
  const verb = payment.outcome === "rejected" ? "Rechazado" : "Confirmado";
  return `${verb}${by(payment.decidedByName)} · ${formatStartTime(payment.decidedAt)}`;
}
