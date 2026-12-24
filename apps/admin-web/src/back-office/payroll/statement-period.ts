import {
  formatListDate,
  type PayStatementLineDto,
} from "@pilates/api-contracts";
import {
  addDays,
  addMonths,
  formatLongDay,
  weekdayOf,
} from "../../lib/bolivia-time";
import { attendanceInReviewMessage } from "./attendance-pending-message";
import { formatPayPeriod } from "./pay-period-search";

const isWeek = (start: string, last: string) =>
  weekdayOf(start) === 1 && addDays(start, 6) === last;

const isQuincena = (start: string, end: string) =>
  (start.endsWith("-01") && end === `${start.slice(0, 7)}-16`) ||
  (start.endsWith("-16") && end === `${addMonths(start.slice(0, 7), 1)}-01`);

const isMonth = (start: string, end: string) =>
  start.endsWith("-01") && end === `${addMonths(start.slice(0, 7), 1)}-01`;

/** «lun 7», leaving the month to the last day when both share it. */
const firstDay = (start: string, last: string) =>
  start.slice(0, 7) === last.slice(0, 7)
    ? formatListDate(start).split(" ").slice(0, 2).join(" ")
    : formatListDate(start);

/**
 * RW-sueldos-periodo-falta-asistencia: a card names a Trainer's week
 * «Semana del lun 7 al dom 13 dic» and her quincena «Quincena del 1 al 15
 * dic»; any other period as before.
 */
export function cardPeriodText(start: string, end: string): string {
  const last = addDays(end, -1);
  if (last === start) {
    // RW-sueldos-dia: «Lunes 23 de noviembre».
    const day = formatLongDay(start);
    return day.charAt(0).toLocaleUpperCase("es") + day.slice(1);
  }
  if (isWeek(start, last)) {
    return `Semana del ${firstDay(start, last)} al ${formatListDate(last)}`;
  }
  if (isQuincena(start, end)) {
    const [, month] = formatListDate(last).split(" ").slice(1);
    return `Quincena del ${Number(start.slice(8))} al ${Number(last.slice(8))} ${month ?? ""}`;
  }
  return formatPayPeriod(start, end);
}

/** «Período de pago» of a Trainer's statement, read from its dates. */
export function payPeriodName(start: string, end: string): string | null {
  const last = addDays(end, -1);
  if (last === start) return "Diario";
  if (isWeek(start, last)) return "Semanal";
  if (isQuincena(start, end)) return "Quincenal";
  if (isMonth(start, end)) return "Mensual";
  return null;
}

const isMissingAttendance = (line: PayStatementLineDto) =>
  line.kind === "attendance_pending";

const isInReview = (line: PayStatementLineDto) =>
  line.kind === "attendance_in_review";

/** The Bs 0 lines that hold a period: the notice names them instead. */
export const holdsPeriod = (line: PayStatementLineDto) =>
  isMissingAttendance(line) || isInReview(line);

/**
 * Follow-up 339 (Option A): a period held by classes without their
 * Attendance says which, once, instead of offering «Aprobar». A line reads
 * «mar 15 dic · 19:00 · Achumani · Reformer · Falta tomar asistencia».
 * 3-A6-02: one in review holds it too, once every Attendance is saved.
 */
export function attendanceHold(lines: PayStatementLineDto[]): string | null {
  const missing = lines.filter(isMissingAttendance);
  const [only] = missing;
  if (only === undefined) {
    return lines.some(isInReview) ? attendanceInReviewMessage : null;
  }
  if (missing.length > 1) {
    return `Faltan guardar ${missing.length} asistencias: se aprueba cuando se guarden.`;
  }
  const [day, time, , classType] = only.detail.split(" · ");
  return day === undefined || time === undefined || classType === undefined
    ? "Falta guardar una asistencia: se aprueba cuando se guarde."
    : `Falta guardar la asistencia de ${classType} del ${day}, ${time}: se aprueba cuando se guarde.`;
}
