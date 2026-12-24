import {
  formatListDate,
  formatMoney,
  type CashCloseDto,
  type CashCloseExplanationDto,
  type CashCloseExplanationInputDto,
} from "@pilates/api-contracts";
import type { GlyphName } from "@pilates/mobile-core";

export type DifferenceReason = CashCloseExplanationInputDto["reason"];

/** The one answer that asks for words, and their limit (backend, 1–500). */
export const otherReason = "other" satisfies DifferenceReason;
export const explanationMaxLength = 500;

type Answer = { icon: GlyphName; label: string; reason: DifferenceReason };

const either: Answer[] = [
  { icon: "info", label: "No sé qué pasó", reason: "unknown" },
  { icon: "pen", label: "Otra cosa", reason: otherReason },
];
const missing: Answer[] = [
  { icon: "money", label: "Di mal el cambio", reason: "wrong_change" },
  { icon: "bag", label: "Pagué algo con la caja", reason: "paid_from_drawer" },
  ...either,
];
const extra: Answer[] = [
  { icon: "money", label: "Cobré de más", reason: "overcharged" },
  { icon: "clipboardCheck", label: "Falta registrar un cobro", reason: "unrecorded_payment" },
  ...either,
];

/** 17B (owner, 2026-12-24): the answers to «¿Qué pasó?» when money is missing, or left over. */
export const answersFor = (differenceCentavos: number): Answer[] =>
  differenceCentavos < 0 ? missing : extra;

/** What «Qué pasó» reads: her own words, or the answer she tapped. */
export const explanationWords = ({ detail, reason }: CashCloseExplanationDto): string =>
  detail ?? [...missing, ...extra].find((answer) => answer.reason === reason)?.label ?? "Otra cosa";

/**
 * Whether the close still waits for its answer: a difference, no note and no
 * explanation. A server from before 1.7.0 sends no `explanation` and is not asked.
 */
export const asksExplanation = (close: CashCloseDto): boolean =>
  close.differenceCentavos !== 0 && close.note === null && close.explanation === null;

const dayBefore = (civilDate: string): string => {
  const day = new Date(`${civilDate}T00:00:00.000Z`);
  day.setUTCDate(day.getUTCDate() - 1);
  return day.toISOString().slice(0, 10);
};

/** «Ayer faltaron Bs 10», «El mar 24 sobraron Bs 5,50»: a day that waits for its answer. */
export function earlierDifference(close: CashCloseDto, today: string): string {
  const [weekday, day] = formatListDate(close.businessDate).split(" ");
  const when = close.businessDate === dayBefore(today) ? "Ayer" : `El ${weekday} ${day}`;
  const verb = close.differenceCentavos < 0 ? "faltaron" : "sobraron";
  return `${when} ${verb} ${formatMoney(Math.abs(close.differenceCentavos))}`;
}
