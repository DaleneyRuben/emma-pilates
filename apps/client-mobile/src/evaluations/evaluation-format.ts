import { formatDateTime, formatListDate, formatTitleDate } from "@pilates/api-contracts";
import { boliviaCivilDate } from "@pilates/mobile-core";

const timeZone = "America/La_Paz";

const clockFormatter = new Intl.DateTimeFormat("es-BO", {
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  timeZone,
});
// Months are first-day civil dates; format them at UTC noon so no zone
// shifts them into the previous month.
// "09:45" in Bolivia time.
export function clockTime(instant: string): string {
  return clockFormatter.format(new Date(instant));
}

// "Lunes 24 de agosto", FIX-090's title date.
export function evaluationDate(instant: string): string {
  return formatTitleDate(instant);
}

// "mié 2 dic", FIX-090's list date.
export function evaluationDayMonth(instant: string): string {
  return formatListDate(instant);
}

// "jue 6 ago · 09:30", FIX-090's date with its time.
export function evaluationDayAndTime(instant: string): string {
  return formatDateTime(instant);
}

// The Bolivia month ("2026-10-01") an instant falls in; today's by default.
export function boliviaMonth(instant: Date | string = new Date()): string {
  return `${boliviaCivilDate(new Date(instant)).slice(0, 7)}-01`;
}

// Finding 64: «Pagada» only once the transfer is confirmed. A server that
// does not send the payment state keeps the old «Pagada».
export function paidEvaluationLabel(paymentState: string | null | undefined): string {
  if (paymentState === "pending") return "Pago en revisión";
  if (paymentState === "rejected") return "Pago rechazado";
  return "Pagada";
}

// NUT-003: a past Evaluation is not always «Realizada». The label is derived.
export function evaluationHistoryLabel(evaluation: {
  state: string;
  included: boolean;
  paymentState?: string | null;
}): string {
  if (evaluation.state === "cancelled") return "Cancelada";
  if (evaluation.state === "no_show") return "No asistió";
  return evaluation.included ? "Incluida" : paidEvaluationLabel(evaluation.paymentState);
}

export function capitalized(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}
