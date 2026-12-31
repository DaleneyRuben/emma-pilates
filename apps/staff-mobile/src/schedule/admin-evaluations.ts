import {
  formatListDate,
  getListAdminEvaluationsQueryKey,
  useListAdminEvaluations,
  type AdminEvaluationDto,
} from "@pilates/api-contracts";
import { boliviaCivilDate, civilDateRange, useRefetchOnFocus } from "@pilates/mobile-core";

import { useStaffFetcher } from "../staff-fetcher";
import { countLabel, dayHeading, minutesLabel, startTime } from "../ui/session-time";

/**
 * E-H14/H15: the day's evaluations for the Administrator and the Coordinator,
 * and the words their list and detail share.
 */

export const kindLabel: Record<AdminEvaluationDto["kind"], string> = {
  first: "Primera evaluación",
  follow_up: "Seguimiento",
};

/**
 * Owner Q6: «Pagada» or «Incluida». None while its transfer is not approved
 * (V07-09), nor from an older API.
 */
export function coverageLabel(evaluation: AdminEvaluationDto): string | null {
  if (isPaid(evaluation)) return "Pagada";
  if (evaluation.coverage === "included") return "Incluida";
  return null;
}

/** Paid and approved: an older API does not say, and only «Pagada» is known. */
export const isPaid = (evaluation: AdminEvaluationDto) =>
  evaluation.coverage === "paid" && evaluation.paymentApproved !== false;

/** V07-09: cancelling it also rejects the transfer the studio has not approved. */
export const awaitsPayment = (evaluation: AdminEvaluationDto) =>
  evaluation.coverage === "paid" && evaluation.paymentApproved === false;

/** «Primera evaluación · Gabriela Rojas». */
export const kindLine = (evaluation: AdminEvaluationDto) =>
  `${kindLabel[evaluation.kind]} · ${evaluation.nutritionistName}`;

export const clock = (evaluation: AdminEvaluationDto) =>
  startTime(evaluation.startsAt, evaluation.endsAt);

/** «Hoy», or «Sáb 12 dic» on another day. */
export function evaluationDay(evaluation: AdminEvaluationDto, now = new Date()): string {
  const date = new Date(evaluation.startsAt);
  if (boliviaCivilDate(date) === boliviaCivilDate(now)) return "Hoy";
  const label = formatListDate(evaluation.startsAt);
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** H15's eyebrow «Hoy · 10:30 · 45 min». */
export const evaluationWhen = (evaluation: AdminEvaluationDto) =>
  `${evaluationDay(evaluation)} · ${clock(evaluation)} · ${minutesLabel(evaluation.startsAt, evaluation.endsAt)}`;

/** H15a/H15c's first fact «Hoy, 10:30 · Isabel Arce». */
export const sheetWhen = (evaluation: AdminEvaluationDto) =>
  `${evaluationDay(evaluation)}, ${clock(evaluation)} · ${evaluation.clientName}`;

/** H14's heading «3 evaluaciones hoy», or «Martes 15 de diciembre · 3 evaluaciones». */
export function evaluationCount(date: string, count: number): string {
  const evaluations = countLabel(count, "evaluación", "evaluaciones");
  return date === boliviaCivilDate(new Date())
    ? `${evaluations} hoy`
    : `${dayHeading(date)} · ${evaluations}`;
}

/** H15's rows, each left out while the evaluation does not carry it (BG-9). */
export function evaluationFacts(evaluation: AdminEvaluationDto) {
  const rows: { label: string; value: string }[] = [];
  const plan = evaluation.planName ?? null;
  if (plan !== null && plan.trim() !== "") {
    rows.push({ label: "Plan", value: plan });
    const ends = evaluation.planEndsOn ?? null;
    if (ends !== null) rows.push({ label: "Vence", value: formatListDate(ends) });
  }
  const phone = evaluation.clientPhone ?? null;
  if (phone !== null && phone.trim() !== "") rows.push({ label: "Teléfono", value: phone });
  return rows;
}

/** The day's booked evaluations at a Branch, earliest first. */
export function useDayEvaluations(date: string, branchId: string | null) {
  const fetcher = useStaffFetcher();
  const { from, until } = civilDateRange(date);
  const query = useListAdminEvaluations(
    { branchId: branchId ?? undefined, from, until, pageSize: 100 },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  useRefetchOnFocus([getListAdminEvaluationsQueryKey()]);
  const items =
    query.data?.status === 200
      ? [...query.data.data.items].sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      : undefined;
  return { items, query };
}
