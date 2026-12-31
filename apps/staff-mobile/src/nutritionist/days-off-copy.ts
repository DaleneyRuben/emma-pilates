import {
  type DayOffDto,
  formatListDate,
  type NutritionistAgendaEntryDto,
} from "@pilates/api-contracts";

import { StaffApiError } from "../staff-api-error";
import { civilDateOf } from "./nutritionist-format";

/** «lun 21 dic», «lun 14 – mié 16 dic», or «lun 28 dic – sáb 2 ene» across months (E-N05). */
export function dayOffRange(startsOn: string, endsOn: string): string {
  const last = formatListDate(endsOn);
  if (startsOn === endsOn) return last;
  const first = formatListDate(startsOn);
  const sameMonth = startsOn.slice(0, 7) === endsOn.slice(0, 7);
  return `${sameMonth ? first.replace(/ \S+$/, "") : first} – ${last}`;
}

/** The reason, with «sin evaluaciones» when none were booked on those days (E-N05). */
export function dayOffDetail(dayOff: DayOffDto): string {
  return dayOff.bookedEvaluations === 0 && dayOff.state !== "rejected"
    ? `${dayOff.reason} · sin evaluaciones`
    : dayOff.reason;
}

export const dayOffTags: Record<DayOffDto["state"], string> = {
  approved: "Aprobado",
  pending: "Pendiente",
  rejected: "Rechazado",
};

/** The request «Pedir días libres» just sent, as the server took it. */
export type SentRequest = Pick<DayOffDto, "dayOffId" | "state">;

/** E-N11b: whether the request she sent still waits for administration. */
export function awaitsAnswer(
  sent: SentRequest | null | undefined,
  items: DayOffDto[] | null,
): boolean {
  if (sent === null || sent === undefined) return false;
  const listed = items?.find((item) => item.dayOffId === sent.dayOffId);
  return (listed?.state ?? sent.state) === "pending";
}

/** E-N11d: the latest refusal's reason, said over the list while that request is listed. */
export function rejectionNotice(items: DayOffDto[]): string | null {
  const latest = items
    .filter((item) => item.state === "rejected" && item.rejectionReason !== null)
    .sort((left, right) => (right.decidedAt ?? "").localeCompare(left.decidedAt ?? ""))[0];
  return latest === undefined ? null : `Motivo del rechazo: «${latest.rejectionReason}»`;
}

const kindLabel: Record<NutritionistAgendaEntryDto["kind"], string> = {
  first: "Primera evaluación",
  follow_up: "Seguimiento",
};

/** E-N11a: «lun 21 dic · Seguimiento» under the Client's name. */
export function bookedEvaluationLine(entry: NutritionistAgendaEntryDto): string {
  return `${formatListDate(civilDateOf(entry.startsAt))} · ${kindLabel[entry.kind]}`;
}

const problems: Record<string, string> = {
  day_off_invalid: "Revisa las fechas: desde hoy y hasta 92 días.",
  day_off_overlaps: "Ya pediste días libres en esas fechas.",
};

export const requestFailure = "No pudimos enviar el pedido. Inténtalo de nuevo.";

export function requestProblem(error: unknown): string {
  const code = error instanceof StaffApiError ? error.code : null;
  return (code === null ? undefined : problems[code]) ?? requestFailure;
}
