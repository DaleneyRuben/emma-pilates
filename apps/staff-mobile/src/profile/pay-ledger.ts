import { formatListDate, formatMoney } from "@pilates/api-contracts";
import type { OwnSalaryPaymentDto, PayStatementDto } from "@pilates/api-contracts";
import { boliviaCivilDate } from "@pilates/mobile-core";

import { payPeriodHeading } from "./pay-period-heading";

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
  // never «En curso». `waiting` while its approval day has not come.
  | { kind: "closed"; approvableOn: string | null; waiting: boolean };

export function statementStatus(
  statement: PayStatementDto,
  payments: OwnSalaryPaymentDto[],
  today: string = boliviaCivilDate(new Date()),
): StatementStatus {
  if (statement.state !== "approved") {
    if (statement.periodEnd > today) return { kind: "open" };
    const approvableOn = statement.approvableOn ?? null;
    return { kind: "closed", approvableOn, waiting: approvableOn !== null && approvableOn > today };
  }
  const paymentId = statement.salaryPaymentId ?? null;
  if (paymentId === null) return { kind: "unpaid" };
  return { kind: "paid", payment: payments.find((payment) => payment.id === paymentId) };
}

/** The row's one line under the period: «Pagado el 18 de noviembre». */
const closedLine = (status: { approvableOn: string | null; waiting: boolean }) =>
  status.waiting && status.approvableOn !== null
    ? `Cerrada · se aprueba desde el ${formatListDate(status.approvableOn)}`
    : "Cerrada · por aprobar";

export function statusLine(status: StatementStatus): string {
  if (status.kind === "open") return "En curso · puede cambiar";
  if (status.kind === "closed") return closedLine(status);
  if (status.kind === "unpaid") return "Aprobada · por pagar";
  return status.payment === undefined
    ? "Pagado"
    : `Pagado el ${formatListDate(status.payment.paidOn)}`;
}

/**
 * E2 B: the state under the statement's total, with its real date: when an
 * open period can be approved, or when an approved one was paid.
 */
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

export function totalStateLine(
  statement: {
    approvableOn?: string | null;
    totalCentavos?: number;
    paidAmountCentavos?: number | null;
  },
  status: StatementStatus,
): string {
  if (status.kind === "open") {
    const approvableOn = statement.approvableOn ?? null;
    return approvableOn === null
      ? "En curso · puede cambiar"
      : `En curso · se aprueba desde el ${formatListDate(approvableOn)}`;
  }
  if (status.kind === "closed") return closedLine(status);
  if (status.kind === "unpaid") return "Aprobada · por pagar";
  const paidLine =
    status.payment === undefined
      ? "Aprobada · pagada"
      : `Aprobada · pagada el ${formatListDate(status.payment.paidOn)}`;
  if (statement.totalCentavos === undefined) return paidLine;
  const paid = paidCentavos(
    { totalCentavos: statement.totalCentavos, paidAmountCentavos: statement.paidAmountCentavos },
    status,
  );
  return paid === statement.totalCentavos
    ? paidLine
    : `${paidLine} · te pagamos ${formatMoney(paid)}`;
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
  note: string;
  /** The payment whose receipt the summary offers, when it has one. */
  receipt: OwnSalaryPaymentDto | null;
};

// What the open period counts so far: a Trainer's classes or a Nutritionist's
// Evaluations; a monthly salary or a base counts no work (review).
const workSoFar = (statement: PayStatementDto): string | null => {
  const count = (kind: string) => statement.lines.filter((line) => line.kind === kind).length;
  const classes = count("class");
  if (classes > 0) return `${classes} ${classes === 1 ? "clase dictada" : "clases dictadas"}`;
  const evaluations = count("evaluation");
  if (evaluations > 0) return `${evaluations} ${evaluations === 1 ? "evaluación" : "evaluaciones"}`;
  return null;
};

/**
 * Proposal B's top card, in order of what matters now: what is owed, then
 * the open period, then the last payment. Statements and payments come
 * newest first.
 */
export function paySummary(
  statements: PayStatementDto[],
  payments: OwnSalaryPaymentDto[],
  today: string = boliviaCivilDate(new Date()),
): PaySummary | null {
  const unpaid = statements.filter(
    (statement) => statementStatus(statement, payments).kind === "unpaid",
  );
  const [onlyUnpaid] = unpaid;
  if (onlyUnpaid !== undefined) {
    return {
      eyebrow: "Por cobrar",
      centavos: unpaid.reduce((total, statement) => total + statement.totalCentavos, 0),
      note:
        unpaid.length === 1
          ? `${payPeriodHeading(onlyUnpaid).label}, ya aprobada. Falta el pago.`
          : `${unpaid.length} liquidaciones aprobadas. Falta el pago.`,
      receipt: null,
    };
  }
  const open = statements.find(
    (statement) => statementStatus(statement, payments, today).kind === "open",
  );
  if (open !== undefined) {
    return {
      eyebrow: `En curso · ${payPeriodHeading(open).heading}`,
      centavos: open.totalCentavos,
      note:
        workSoFar(open) === null
          ? "Puede cambiar hasta que administración lo apruebe."
          : `${workSoFar(open)} hasta hoy · puede cambiar hasta que administración lo apruebe.`,
      receipt: null,
    };
  }
  const closed = statements.find(
    (statement) => statementStatus(statement, payments, today).kind === "closed",
  );
  if (closed !== undefined) {
    const status = statementStatus(closed, payments, today);
    const waitsFor =
      status.kind === "closed" && status.waiting && status.approvableOn !== null
        ? status.approvableOn
        : null;
    return {
      eyebrow: `Por aprobar · ${payPeriodHeading(closed).heading}`,
      centavos: closed.totalCentavos,
      note:
        waitsFor === null
          ? "Ya cerró. Falta que administración la apruebe."
          : `Ya cerró. Administración la aprueba desde el ${formatListDate(waitsFor)}.`,
      receipt: null,
    };
  }
  const [last] = payments;
  if (last === undefined) return null;
  const statement = statements.find((candidate) => candidate.salaryPaymentId === last.id);
  const receipt = (last.receiptUrl ?? null) === null ? null : last;
  const paidFor =
    statement === undefined
      ? "Pago registrado por administración."
      : `${payPeriodHeading(statement).label}.`;
  return {
    eyebrow: `Último pago · ${formatListDate(last.paidOn)}`,
    centavos: last.amountCentavos,
    note: receipt === null ? `${paidFor} Sin comprobante adjunto.` : paidFor,
    receipt,
  };
}
