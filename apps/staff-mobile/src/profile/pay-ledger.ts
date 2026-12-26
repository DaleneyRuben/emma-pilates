import { formatListDate, formatMoney } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import { boliviaCivilDate } from "@pilates/mobile-core";

import { type PeriodKind, payPeriodHeading, periodKind, periodNoun } from "./pay-period-heading";

/**
 * Finding 111: where a statement stands. An approved statement with a
 * `salaryPaymentId` was paid by that payment; the payment may be missing
 * from her list if it was voided since.
 */
export type StatementStatus =
  | { kind: "paid"; payment: OwnSalaryPaymentDto | undefined }
  | { kind: "unpaid" }
  | { kind: "open" }
  // Its period is over but it is not approved yet (test session, item 12):
  // never «Mes en curso». `waiting` while its approval day has not come.
  | { kind: "closed"; approvableOn: string | null; waiting: boolean }
  // AFT-027 (E-M01q): over, and held by classes without their Attendance.
  | { kind: "blocked"; missing: number };

export function statementStatus(
  statement: PayStatementDto,
  payments: OwnSalaryPaymentDto[],
  today: string = boliviaCivilDate(new Date()),
): StatementStatus {
  if (statement.state !== "approved") {
    // An Evaluation is done and to collect the day it takes place (339a, audit 2-192).
    if ((statement.evaluationId ?? null) !== null) {
      return { kind: "closed", approvableOn: null, waiting: false };
    }
    if (statement.periodEnd > today) return { kind: "open" };
    const missing = statement.classesWithoutAttendance ?? 0;
    if (missing > 0) return { kind: "blocked", missing };
    const approvableOn = statement.approvableOn ?? null;
    return { kind: "closed", approvableOn, waiting: approvableOn !== null && approvableOn > today };
  }
  const paymentId = statement.salaryPaymentId ?? null;
  if (paymentId === null) return { kind: "unpaid" };
  return { kind: "paid", payment: payments.find((payment) => payment.id === paymentId) };
}

/**
 * Decision 1.4 (E-M01, E-M01c, E-M02): the row's line under the period in
 * «Historial». The row the Mis pagos card already names (`inSummary`) drops
 * what the card says: «Mes en curso», «Revisado».
 */
export function statusLine(
  status: StatementStatus,
  { inSummary = false, kind = "month" }: { inSummary?: boolean; kind?: PeriodKind } = {},
): string {
  // AFT-027 (E-M01p, E-M01r): a day, a week or a quincena is «En curso».
  if (status.kind === "open" && kind !== "month") return "En curso";
  if (status.kind === "open") return inSummary ? "Mes en curso" : "Mes en curso · puede cambiar";
  if (status.kind === "blocked") {
    return status.missing === 1 ? "Falta 1 asistencia" : `Faltan ${status.missing} asistencias`;
  }
  if (status.kind === "closed") return "En revisión";
  if (status.kind === "unpaid") return inSummary ? "Revisado" : "Revisado · falta pagarte";
  return status.payment === undefined
    ? "Pagado"
    : `Pagado el ${formatListDate(status.payment.paidOn)}`;
}

/**
 * What she was paid for a statement: the Administrator may pay an amount
 * other than its total (staff payments review); otherwise the total.
 */
export function paidCentavos(
  statement: Pick<PayStatementDto, "totalCentavos" | "paidAmountCentavos">,
  status: StatementStatus,
): number {
  if (status.kind !== "paid") return statement.totalCentavos;
  return status.payment?.amountCentavos ?? statement.paidAmountCentavos ?? statement.totalCentavos;
}

const closedNoun: Record<PeriodKind, string> = {
  day: "Día cerrado",
  week: "Semana cerrada",
  half: "Quincena cerrada",
  month: "Mes cerrado",
  short: "Período cerrado",
  evaluation: "Evaluación hecha",
};

// «la» for a semana, quincena or evaluación; «lo» for a día, mes or período.
const pronoun = (kind: PeriodKind) =>
  kind === "week" || kind === "half" || kind === "evaluation" ? "la" : "lo";

/**
 * «Mes cerrado · administración lo revisa desde el mié 2 dic»; a day, a week
 * or a quincena names itself (final round 2, finding 3).
 */
const closedLine = (status: { approvableOn: string | null; waiting: boolean }, kind: PeriodKind) =>
  status.waiting && status.approvableOn !== null
    ? `${closedNoun[kind]} · administración ${pronoun(kind)} revisa desde el ${formatListDate(status.approvableOn)}`
    : `${closedNoun[kind]} · administración ${pronoun(kind)} está revisando`;

const kindOf = (statement: {
  periodStart?: string;
  periodEnd?: string;
  evaluationId?: string | null;
}): PeriodKind =>
  statement.periodStart === undefined || statement.periodEnd === undefined
    ? "month"
    : periodKind({
        periodStart: statement.periodStart,
        periodEnd: statement.periodEnd,
        evaluationId: statement.evaluationId,
      });

/**
 * E-M06–M06g (decision 1.4): the state under the statement's total, with its
 * real date: when administration reviews an open period, or what she was paid.
 */
export function totalStateLine(
  statement: {
    periodStart?: string;
    periodEnd?: string;
    evaluationId?: string | null;
    approvableOn?: string | null;
    totalCentavos?: number;
    paidAmountCentavos?: number | null;
  },
  status: StatementStatus,
): string {
  const kind = kindOf(statement);
  if (status.kind === "open") {
    const approvableOn = statement.approvableOn ?? null;
    // «Semana en curso · administración la revisa…»: the noun «la» refers to.
    const running = `${periodNoun[kind].charAt(0).toUpperCase()}${periodNoun[kind].slice(1)} en curso`;
    return approvableOn === null
      ? `${running} · puede cambiar`
      : `${running} · administración ${pronoun(kind)} revisa desde el ${formatListDate(approvableOn)}`;
  }
  if (status.kind === "closed") return closedLine(status, kind);
  if (status.kind === "blocked") return statusLine(status);
  if (status.kind === "unpaid") return "Revisado · falta pagarte";
  if (statement.totalCentavos === undefined) return "Revisado";
  const paid = paidCentavos(
    { totalCentavos: statement.totalCentavos, paidAmountCentavos: statement.paidAmountCentavos },
    status,
  );
  return paid === statement.totalCentavos
    ? "Revisado"
    : `Revisado · te pagamos ${formatMoney(paid)}`;
}

/** Payments Nómina recorded without a statement, such as one paid by hand. */
export function otherPayments(
  statements: PayStatementDto[],
  payments: OwnSalaryPaymentDto[],
): OwnSalaryPaymentDto[] {
  const linked = new Set(statements.map((statement) => statement.salaryPaymentId ?? null));
  return payments.filter((payment) => !linked.has(payment.id));
}

export type PaySummary = {
  eyebrow: string;
  centavos: number;
  note: string | null;
  /** The payment whose receipt the summary offers, when it has one. */
  receipt: OwnSalaryPaymentDto | null;
  /** The one statement the card names, whose «Historial» row then says less. */
  statementId: string | null;
  /** AFT-027 (E-M01q, option A): the aviso and «Guardar asistencia» under the card. */
  blocked?: { text: string };
};

/** «Falta guardar la asistencia de Reformer del mar 15 dic, 19:00. Tu quincena se revisa cuando la guardes.» */
function blockedText(statement: PayStatementDto, missing: number): string {
  const noun = periodNoun[periodKind(statement)];
  const [only] = statement.missingAttendance ?? [];
  if (missing === 1 && only !== undefined) {
    return `Falta guardar la asistencia de ${only.classType} del ${only.day}, ${only.time}. Tu ${noun} se revisa cuando la guardes.`;
  }
  return `Falta guardar la asistencia de ${missing} ${missing === 1 ? "clase" : "clases"}. Tu ${noun} se revisa cuando ${missing === 1 ? "la guardes" : "las guardes"}.`;
}

/** «Tu pago del 1 al 15 dic» from «Pago del 1 al 15 dic». */
const yourPayOf = (statement: PayStatementDto) => {
  const { label } = payPeriodHeading(statement);
  return `Tu ${label.charAt(0).toLowerCase()}${label.slice(1)}`;
};

/** AFT-027 (E-M01p, E-M01r): the card over a period still running. */
function openEyebrow(statement: PayStatementDto, today: string): string {
  const kind = periodKind(statement);
  if (kind === "day" && statement.periodStart === today) return "Tu pago de hoy";
  if (kind === "week") return "Tu pago de esta semana";
  if (kind === "half") return "Tu pago de esta quincena";
  if (kind === "month") return payPeriodHeading(statement).hero;
  return yourPayOf(statement);
}

// What a period counts: a Trainer's classes or a Nutritionist's Evaluations;
// a monthly salary or a base counts no work (review).
const workSoFar = (statement: PayStatementDto): string | null => {
  const count = (...kinds: string[]) =>
    statement.lines.filter((line) => kinds.includes(line.kind)).length;
  // A class nobody came to was taught too, as «Lo que ganaste» counts it.
  const classes = count("class", "nobody_attended");
  if (classes > 0) return `${classes} ${classes === 1 ? "clase dictada" : "clases dictadas"}`;
  const evaluations = count("evaluation");
  if (evaluations > 0) return `${evaluations} ${evaluations === 1 ? "evaluación" : "evaluaciones"}`;
  return null;
};

/**
 * Proposal B's top card, in order of what matters now: what is owed, then
 * the open period, then a closed one in review, then the last payment.
 * Statements and payments come newest first.
 */
export function paySummary(
  statements: PayStatementDto[],
  payments: OwnSalaryPaymentDto[],
  today: string = boliviaCivilDate(new Date()),
): PaySummary | null {
  const statusOf = (statement: PayStatementDto) => statementStatus(statement, payments, today);
  // AFT-027 (E-M03p): a Nutritionist collects each Evaluation apart.
  const evaluations = statements.filter(
    (statement) => periodKind(statement) === "evaluation" && statement.state !== "approved",
  );
  if (evaluations.length > 0) {
    return {
      eyebrow: "Por cobrar",
      centavos: evaluations.reduce((total, statement) => total + statement.totalCentavos, 0),
      note: `${evaluations.length === 1 ? "1 evaluación · se paga aparte" : `${evaluations.length} evaluaciones · cada una se paga aparte`}`,
      receipt: null,
      statementId: evaluations.length === 1 ? (evaluations[0]?.id ?? null) : null,
    };
  }
  const unpaid = statements.filter((statement) => statusOf(statement).kind === "unpaid");
  const [onlyUnpaid] = unpaid;
  if (onlyUnpaid !== undefined) {
    const one = unpaid.length === 1;
    return {
      eyebrow: "Por cobrar",
      centavos: unpaid.reduce((total, statement) => total + statement.totalCentavos, 0),
      note: one
        ? `${payPeriodHeading(onlyUnpaid).name} · revisado · falta pagarte`
        : `${unpaid.length} pagos revisados · falta pagarte`,
      receipt: null,
      statementId: one ? onlyUnpaid.id : null,
    };
  }
  // AFT-027 (E-M01q): a closed period a missing Attendance holds comes first.
  const held = statements.find((statement) => statusOf(statement).kind === "blocked");
  if (held !== undefined) {
    const status = statusOf(held);
    const work = workSoFar(held);
    const closed = closedNoun[periodKind(held)];
    return {
      eyebrow: yourPayOf(held),
      centavos: held.totalCentavos,
      note: work === null ? closed : `${closed} · ${work}`,
      receipt: null,
      statementId: held.id,
      blocked: { text: blockedText(held, status.kind === "blocked" ? status.missing : 1) },
    };
  }
  const open = statements.find((statement) => statusOf(statement).kind === "open");
  if (open !== undefined) {
    const work = workSoFar(open);
    const monthly = periodKind(open) === "month";
    const label = open.periodLabel ?? payPeriodHeading(open).name;
    return {
      eyebrow: openEyebrow(open, today),
      centavos: open.totalCentavos,
      note: monthly
        ? `${work ?? "Mes en curso"} · puede cambiar`
        : `${[label, ...(work === null ? [] : [work])].join(" · ")} · puede cambiar`,
      receipt: null,
      statementId: open.id,
    };
  }
  const closed = statements.find((statement) => statusOf(statement).kind === "closed");
  if (closed !== undefined) {
    const status = statusOf(closed);
    const work = workSoFar(closed);
    const line = status.kind === "closed" ? closedLine(status, periodKind(closed)) : "";
    return {
      eyebrow: payPeriodHeading(closed).hero,
      centavos: closed.totalCentavos,
      // E-M12b: a closed month adds her count.
      note: work === null ? `${line}.` : `${line}. ${work}.`,
      receipt: null,
      statementId: closed.id,
    };
  }
  const [last] = payments;
  if (last === undefined) return null;
  return {
    eyebrow: `Último pago · ${formatListDate(last.paidOn)}`,
    centavos: last.amountCentavos,
    // E-M01d, E-M01e: the card says no more than the date and the amount.
    note: null,
    receipt: (last.receiptUrl ?? null) === null ? null : last,
    statementId: null,
  };
}
