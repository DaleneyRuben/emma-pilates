import { formatListDate } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import { boliviaCivilDate } from "@pilates/mobile-core";

import { type StatementStatus, paidCentavos, statementStatus, statusLine } from "./pay-ledger";
import { payPeriodHeading, periodKind } from "./pay-period-heading";

/** One row of «Historial»: a statement, or a Nutritionist's paid week. */
export type HistoryEntry = {
  key: string;
  /** The statement it opens; a week of paid Evaluations has none. */
  statementId: string | null;
  /** The Monday of the paid week it opens instead (EP-semana-fila). */
  week?: string;
  title: string;
  line: string;
  centavos: number;
  status: StatementStatus["kind"];
  /** The «Historial» label of what it opens: «Pago del 1 al 17 nov». */
  label: string;
};

const civilUtc = (date: string) => new Date(`${date}T00:00:00.000Z`);
const dayMonth = (date: string) => formatListDate(date).split(" ").slice(1).join(" ");

/** The Monday of a civil date's week. */
function mondayOf(date: string): string {
  const day = civilUtc(date);
  const back = (day.getUTCDay() + 6) % 7;
  return new Date(day.getTime() - back * 24 * 60 * 60 * 1_000).toISOString().slice(0, 10);
}

const clientOf = (statement: PayStatementDto) =>
  (statement.periodLabel ?? "").replace(/^Evaluación · /, "");

function paidLine(status: StatementStatus): string {
  const line = statusLine(status);
  return `${line.charAt(0).toLowerCase()}${line.slice(1)}`;
}

function statementEntry(
  statement: PayStatementDto,
  payments: OwnSalaryPaymentDto[],
  today: string,
  summaryId: string | null,
): HistoryEntry {
  const status = statementStatus(statement, payments, today);
  const kind = periodKind(statement);
  const heading = payPeriodHeading(statement);
  const base = {
    key: statement.id,
    statementId: statement.id,
    centavos: paidCentavos(statement, status),
    status: status.kind,
    label: heading.label,
  };
  // AFT-027 (E-M03p): «Evaluación · mié 16 dic», «Mariana Peña · por cobrar».
  if (kind === "evaluation") {
    return {
      ...base,
      title: `Evaluación · ${formatListDate(statement.periodStart)}`,
      label: `Evaluación · ${formatListDate(statement.periodStart)}`,
      line: `${clientOf(statement)} · ${status.kind === "paid" ? paidLine(status) : "por cobrar"}`,
    };
  }
  const line = statusLine(status, { inSummary: statement.id === summaryId, kind });
  // A Nutritionist's month from before AFT-027 says so (E-M03p).
  const byMonth = kind === "month" && statement.lines.some((item) => item.kind === "evaluation");
  return {
    ...base,
    title: kind === "month" ? heading.short : (statement.periodLabel ?? heading.short),
    line: byMonth ? `Por mes, antes del cambio · ${paidLine(status)}` : line,
  };
}

/** «EP-semana» and «EP-mes»: the paid Evaluations of a week, by its Monday, or of a month. */
export type PaidPeriod = { month: string } | { week: string };

const isPaidEvaluation = (statement: PayStatementDto) =>
  periodKind(statement) === "evaluation" && statement.state === "approved";

export const paidEvaluations = (
  statements: PayStatementDto[],
  period: PaidPeriod,
): PayStatementDto[] =>
  statements.filter(
    (statement) =>
      isPaidEvaluation(statement) &&
      ("week" in period
        ? mondayOf(statement.periodStart) === period.week
        : statement.periodStart.startsWith(period.month)),
  );

/** One row per paid Evaluation, as in «Historial», newest first. */
export const paidEvaluationEntries = (
  members: PayStatementDto[],
  payments: OwnSalaryPaymentDto[],
  today: string = boliviaCivilDate(new Date()),
): HistoryEntry[] => members.map((member) => statementEntry(member, payments, today, null));

/** «7–12 dic»: from the first to the last of the week's Evaluations. */
export function weekTitle(members: PayStatementDto[], week: string): string {
  const days = members.map((member) => member.periodStart).sort();
  const first = days[0] ?? week;
  const last = days.at(-1) ?? first;
  if (first === last) return dayMonth(first);
  return first.slice(0, 7) === last.slice(0, 7)
    ? `${civilUtc(first).getUTCDate()}–${dayMonth(last)}`
    : `${dayMonth(first)} – ${dayMonth(last)}`;
}

/**
 * Finding 111 and AFT-027: «Historial», newest first. A Nutritionist's
 * Evaluations of this week, or not paid yet, are one row each; each earlier
 * week of paid ones is one row, «7–12 dic · 4 evaluaciones».
 */
export function historyEntries(
  statements: PayStatementDto[],
  payments: OwnSalaryPaymentDto[],
  today: string = boliviaCivilDate(new Date()),
  summaryId: string | null = null,
): HistoryEntry[] {
  const thisWeek = mondayOf(today);
  const entries: HistoryEntry[] = [];
  const weeks = new Map<string, PayStatementDto[]>();
  for (const statement of statements) {
    const grouped = isPaidEvaluation(statement) && mondayOf(statement.periodStart) < thisWeek;
    if (!grouped) {
      entries.push(statementEntry(statement, payments, today, summaryId));
      continue;
    }
    const week = mondayOf(statement.periodStart);
    const members = weeks.get(week);
    if (members !== undefined) {
      members.push(statement);
      continue;
    }
    const started = [statement];
    weeks.set(week, started);
    entries.push({
      key: `week-${week}`,
      statementId: null,
      week,
      title: week,
      line: "",
      centavos: 0,
      status: "paid",
      label: "",
    });
  }
  return entries.map((entry) => {
    if (entry.week === undefined) return entry;
    const members = weeks.get(entry.week) ?? [];
    const title = weekTitle(members, entry.week);
    const count = members.length;
    return {
      ...entry,
      title,
      line: `${count} ${count === 1 ? "evaluación pagada" : "evaluaciones · cada una pagada aparte"}`,
      centavos: members.reduce(
        (total, member) => total + paidCentavos(member, statementStatus(member, payments, today)),
        0,
      ),
      label: title,
    };
  });
}
