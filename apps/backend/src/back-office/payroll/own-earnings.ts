import { bolivianosText } from './pay-line-detail';
import { monthOf, type PayPeriod } from './pay-period';
import {
  payPeriodLabel,
  payPeriodShape,
  type PayPeriodShape,
} from './pay-period-label';

// Follow-up 339a, «Lo que ganaste por mes» (owner, 2026-12-17): computed from
// her statements and their lines, nothing stored. A month counts the work
// done on its dates; «pagado» is the part of it whose statements are paid,
// «por cobrar» the rest, a period still running included.

export type EarningStatement = {
  id: string;
  periodStart: Date;
  periodEnd: Date;
  state: 'DRAFT' | 'APPROVED';
  approvableOn: Date;
  evaluationId: string | null;
  totalCentavos: number;
  paidOn: Date | null;
  lines: { kind: string; detail: string; amountCentavos: number }[];
};

export type EarningPeriod = {
  statementId: string;
  label: string;
  periodStart: Date;
  periodEnd: Date;
  amountCentavos: number;
  kind: PayPeriodShape;
  // Her classes in it dated in the month read.
  classCount: number;
  // paid; in_review: over, waiting to be paid; running: still going.
  standing: 'paid' | 'in_review' | 'running';
  // As on Mis pagos: until they are saved nobody can review the period.
  classesWithoutAttendance: number;
  paidOn: Date | null;
};

export type EarningConcept = {
  kind: 'base' | 'new_clients' | 'renewal_bonus';
  amountCentavos: number | null;
  detail: string | null;
  // A bonus still to be decided: the day it is.
  decidedOn: Date | null;
};

const shortMonths = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];
const dayMilliseconds = 86_400_000;

// A class line starts with its day, «lun 2 nov · 10:00 · …»; the period
// tells its year. Lines with no day (a commission) count on the first day.
const lineDay = (
  detail: string,
  period: { periodStart: Date; periodEnd: Date },
): Date => {
  const [, date, month] = detail.split(' · ')[0].split(' ');
  const monthIndex = shortMonths.indexOf(month ?? '');
  const dayOfMonth = Number(date);
  if (monthIndex >= 0 && Number.isInteger(dayOfMonth)) {
    for (
      let cursor = period.periodStart.getTime();
      cursor < period.periodEnd.getTime();
      cursor += dayMilliseconds
    ) {
      const candidate = new Date(cursor);
      if (
        candidate.getUTCMonth() === monthIndex &&
        candidate.getUTCDate() === dayOfMonth
      ) {
        return candidate;
      }
    }
  }
  return period.periodStart;
};

// What counts as a class taught: as on Mis pagos, a class nobody came to is one.
const classKinds = ['CLASS', 'NOBODY_ATTENDED'];

const sameMonth = (a: Date, b: Date) => monthOf(a).getTime() === b.getTime();

/** What of a statement was earned in a month. */
const shareIn = (statement: EarningStatement, month: Date): number =>
  statement.lines
    .filter((line) => sameMonth(lineDay(line.detail, statement), month))
    .reduce((sum, line) => sum + line.amountCentavos, 0);

const touches = (statement: EarningStatement, month: Date) =>
  statement.lines.some((line) =>
    sameMonth(lineDay(line.detail, statement), month),
  );

const nextMonth = (month: Date) =>
  new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));

const standingOf = (
  statement: EarningStatement,
  today: Date,
): EarningPeriod['standing'] => {
  if (statement.state === 'APPROVED') return 'paid';
  return statement.periodEnd.getTime() > today.getTime()
    ? 'running'
    : 'in_review';
};

// «4 × Bs 50 · 1 × Bs 80», the new Clients grouped by what each paid.
const newClientsText = (amounts: number[]): string => {
  const counts = new Map<number, number>();
  for (const amount of amounts)
    counts.set(amount, (counts.get(amount) ?? 0) + 1);
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([amount, count]) => `${count} × ${bolivianosText(amount)}`)
    .join(' · ');
};

const isBonusUndecided = (statement: EarningStatement, today: Date) =>
  statement.state === 'DRAFT' &&
  statement.approvableOn.getTime() > today.getTime();

const coordinatorConcepts = (
  statements: EarningStatement[],
  month: Date,
  today: Date,
): EarningConcept[] | null => {
  const lines = statements
    .filter((statement) => touches(statement, month))
    .flatMap((statement) =>
      statement.lines.map((line) => ({ line, statement })),
    );
  const base = lines.find(({ line }) => line.kind === 'BASE');
  const newClients = lines.filter(({ line }) => line.kind === 'NEW_CLIENT');
  if (base === undefined && newClients.length === 0) return null;
  const owner = (base ?? newClients[0]).statement;
  const bonus = lines.find(({ line }) => line.kind === 'BONUS');
  const undecided = isBonusUndecided(owner, today);
  return [
    {
      kind: 'base',
      amountCentavos: base?.line.amountCentavos ?? 0,
      detail: null,
      decidedOn: null,
    },
    {
      kind: 'new_clients',
      amountCentavos: newClients.reduce(
        (sum, { line }) => sum + line.amountCentavos,
        0,
      ),
      detail:
        newClients.length === 0
          ? null
          : newClientsText(newClients.map(({ line }) => line.amountCentavos)),
      decidedOn: null,
    },
    undecided
      ? {
          kind: 'renewal_bonus',
          amountCentavos: null,
          detail: null,
          decidedOn: owner.approvableOn,
        }
      : {
          kind: 'renewal_bonus',
          amountCentavos: bonus?.line.amountCentavos ?? 0,
          detail: null,
          decidedOn: null,
        },
  ];
};

export const monthEarnings = (
  statements: EarningStatement[],
  month: Date,
  today: Date,
) => {
  const inMonth = statements
    .filter((statement) => touches(statement, month))
    .sort(
      (a, b) =>
        a.periodStart.getTime() - b.periodStart.getTime() ||
        a.periodEnd.getTime() - b.periodEnd.getTime(),
    );
  const totalCentavos = inMonth.reduce(
    (sum, statement) => sum + shareIn(statement, month),
    0,
  );
  const paidCentavos = inMonth
    .filter((statement) => statement.state === 'APPROVED')
    .reduce((sum, statement) => sum + shareIn(statement, month), 0);
  const concepts = coordinatorConcepts(inMonth, month, today);
  const evaluations = inMonth.filter(
    (statement) => statement.evaluationId !== null,
  );
  const evaluationLines = (paid: boolean) =>
    inMonth
      .filter((statement) => (statement.state === 'APPROVED') === paid)
      .flatMap((statement) =>
        statement.lines.filter(
          (line) =>
            line.kind === 'EVALUATION' &&
            sameMonth(lineDay(line.detail, statement), month),
        ),
      );
  return {
    month,
    totalCentavos,
    paidCentavos,
    pendingCentavos: totalCentavos - paidCentavos,
    untilToday:
      concepts?.some((concept) => concept.decidedOn !== null) ?? false,
    periods: inMonth
      .filter((statement) => statement.evaluationId === null)
      .map((statement): EarningPeriod => ({
        statementId: statement.id,
        label: payPeriodLabel({
          from: statement.periodStart,
          until: statement.periodEnd,
        }),
        periodStart: statement.periodStart,
        periodEnd: statement.periodEnd,
        amountCentavos: shareIn(statement, month),
        kind: payPeriodShape({
          from: statement.periodStart,
          until: statement.periodEnd,
        }),
        classCount: statement.lines.filter(
          (line) =>
            classKinds.includes(line.kind) &&
            sameMonth(lineDay(line.detail, statement), month),
        ).length,
        standing: standingOf(statement, today),
        classesWithoutAttendance: statement.lines.filter(
          (line) => line.kind === 'ATTENDANCE_PENDING',
        ).length,
        paidOn: statement.paidOn,
      })),
    concepts,
    evaluations:
      evaluations.length === 0 &&
      !inMonth.some((statement) =>
        statement.lines.some((line) => line.kind === 'EVALUATION'),
      )
        ? null
        : {
            paidCount: evaluationLines(true).length,
            paidCentavos: evaluationLines(true).reduce(
              (sum, line) => sum + line.amountCentavos,
              0,
            ),
            pendingCount: evaluationLines(false).length,
            pendingCentavos: evaluationLines(false).reduce(
              (sum, line) => sum + line.amountCentavos,
              0,
            ),
          },
  };
};

export type MonthEarnings = ReturnType<typeof monthEarnings>;

// «Meses anteriores»: each month before `month` she earned in, newest
// first, its total and what of it is paid. The Coordinator's say her base
// and her bonuses apart.
export const earlierMonths = (
  statements: EarningStatement[],
  month: Date,
  today: Date,
) => {
  const months = new Map<number, Date>();
  for (const statement of statements) {
    for (const line of statement.lines) {
      const earned = monthOf(lineDay(line.detail, statement));
      if (earned.getTime() < month.getTime()) {
        months.set(earned.getTime(), earned);
      }
    }
  }
  return [...months.values()]
    .sort((a, b) => b.getTime() - a.getTime())
    .map((earned) => {
      const inMonth = statements.filter((statement) =>
        touches(statement, earned),
      );
      const paid = inMonth.filter(
        (statement) => statement.state === 'APPROVED',
      );
      const lastPaidOn = paid
        .map((statement) => statement.paidOn)
        .filter((paidOn): paidOn is Date => paidOn !== null)
        .sort((a, b) => b.getTime() - a.getTime())[0];
      const sumOf = (kinds: string[]) =>
        inMonth
          .flatMap((statement) =>
            statement.lines.filter(
              (line) =>
                kinds.includes(line.kind) &&
                sameMonth(lineDay(line.detail, statement), earned),
            ),
          )
          .reduce((sum, line) => sum + line.amountCentavos, 0);
      const base = inMonth.find((statement) =>
        statement.lines.some((line) => line.kind === 'BASE'),
      );
      const coordinator = base !== undefined;
      return {
        month: earned,
        totalCentavos: inMonth.reduce(
          (sum, statement) => sum + shareIn(statement, earned),
          0,
        ),
        paidCentavos: paid.reduce(
          (sum, statement) => sum + shareIn(statement, earned),
          0,
        ),
        lastPaidOn: lastPaidOn ?? null,
        baseCentavos: coordinator ? sumOf(['BASE']) : null,
        bonusesCentavos: coordinator ? sumOf(['NEW_CLIENT', 'BONUS']) : null,
        // «Por calcular» until then, never «sin bonos».
        bonusDecidedOn:
          base !== undefined && isBonusUndecided(base, today)
            ? base.approvableOn
            : null,
        // E-M10c: her earlier month opens her statement (E-M06e).
        statementId: base?.id ?? null,
        // E-M10n: a Nutritionist's month from before AFT-027.
        paidByMonth: inMonth.some(
          (statement) =>
            statement.evaluationId === null &&
            statement.lines.some((line) => line.kind === 'EVALUATION'),
        ),
      };
    });
};

export const monthRange = (month: Date): PayPeriod => ({
  from: month,
  until: nextMonth(month),
});
