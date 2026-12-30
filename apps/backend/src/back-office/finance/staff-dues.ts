import { approvableOn } from '../payroll/pay-statement-rows';
import type { PayPeriod } from '../payroll/pay-period';
import { unpaidPartsOf } from '../payroll/trainer-period-drafts';
import {
  trainerPeriodsBetween,
  type TrainerPeriodRow,
} from '../payroll/trainer-pay-periods';
import type { StaffDue, StaffDueKind } from './month-costs';

// What the staff is still owed (month-costs.ts), period by period: a drafted
// statement once the period is over; before, what the draft has so far plus
// the published classes to come. Money is centavos.

const dayMilliseconds = 86_400_000;

const daysOf = ({ from, until }: PayPeriod): number =>
  (until.getTime() - from.getTime()) / dayMilliseconds;

export const dueKindOf = (role: string): StaffDueKind => {
  if (role === 'TRAINER') return 'trainers';
  return role === 'NUTRITIONIST' ? 'nutritionist' : 'salaries';
};

type StatementLine = { kind: string; amountCentavos: number };
type Period = {
  staffMemberId: string;
  periodStart: Date;
  periodEnd: Date;
  evaluationId: string | null;
};
export type DueStatement = Period & {
  role: string;
  totalCentavos: number;
  lines: StatementLine[];
};

const notClasses = ['COMMISSION', 'MINIMUM_NOT_MET'];
const unsettled = ['ATTENDANCE_PENDING', 'ATTENDANCE_IN_REVIEW'];

// A class waiting for its attendance is Bs 0 in the draft and is paid later.
const draftedClasses = (
  statement: Pick<DueStatement, 'totalCentavos' | 'lines'>,
  classCentavos: number,
) => ({
  amountCentavos:
    statement.totalCentavos +
    classCentavos *
      statement.lines.filter((line) => unsettled.includes(line.kind)).length,
  classes: statement.lines.filter((line) => !notClasses.includes(line.kind))
    .length,
});

/** A statement not paid, whose period is over. */
export const statementDue = (
  statement: DueStatement,
  classCentavos: number,
): StaffDue => {
  const kind = dueKindOf(statement.role);
  return {
    staffMemberId: statement.staffMemberId,
    kind,
    begins: statement.periodStart,
    ends: statement.periodEnd,
    dueOn: approvableOn({
      periodStart: statement.periodStart,
      periodEnd: statement.periodEnd,
      evaluationId: statement.evaluationId,
      staffMember: { role: statement.role },
    }),
    ...(kind === 'trainers'
      ? draftedClasses(statement, classCentavos)
      : { amountCentavos: statement.totalCentavos, classes: 0 }),
    estimated: false,
  };
};

/** A Trainer's periods that touch the month and are not over. */
export const openTrainerDues = (input: {
  staffMemberId: string;
  rows: TrainerPeriodRow[];
  month: PayPeriod;
  today: Date;
  /** Hers, live. */
  statements: (DueStatement & { paid: boolean })[];
  /** The day of each of her classes, none cancelled. */
  sessionDays: Date[];
  classCentavos: number;
}): StaffDue[] => {
  const { statements, today, classCentavos } = input;
  // A part of the period settled apart, or over and drafted apart, is not in
  // the rest of it.
  const isApart = (statement: (typeof statements)[number]) =>
    statement.paid || statement.periodEnd <= today;
  const apart = statements
    .filter(isApart)
    .map((row) => ({ from: row.periodStart, until: row.periodEnd }));
  return trainerPeriodsBetween(input.rows, input.month.from, input.month.until)
    .flatMap((period) => unpaidPartsOf(period, apart))
    .filter((part) => part.until > today)
    .flatMap((part) => {
      const drafts = statements.filter(
        (row) =>
          !isApart(row) &&
          row.periodStart >= part.from &&
          row.periodStart < part.until,
      );
      const drafted = draftedClasses(
        {
          totalCentavos: drafts.reduce(
            (total, row) => total + row.totalCentavos,
            0,
          ),
          lines: drafts.flatMap((row) => row.lines),
        },
        classCentavos,
      );
      const published = input.sessionDays.filter(
        (day) => part.from <= day && day < part.until,
      ).length;
      const toCome = Math.max(0, published - drafted.classes);
      const amountCentavos = drafted.amountCentavos + toCome * classCentavos;
      return amountCentavos === 0
        ? []
        : [
            {
              staffMemberId: input.staffMemberId,
              kind: 'trainers' as const,
              begins: part.from,
              ends: part.until,
              dueOn: part.until,
              amountCentavos,
              classes: drafted.classes + toCome,
              estimated: true,
            },
          ];
    });
};

/**
 * The configured salary of a month nobody drafted yet. The days another
 * statement covers (she was a Trainer until the 6th) are taken off.
 */
export const unstatedSalaryDues = (
  salaried: { staffMemberId: string; role: string; amountCentavos: number }[],
  month: PayPeriod,
  statements: Period[],
): StaffDue[] =>
  salaried.flatMap(({ staffMemberId, role, amountCentavos }) => {
    const covered = statements
      .filter(
        (row) =>
          row.staffMemberId === staffMemberId && row.evaluationId === null,
      )
      .map((row) => ({ from: row.periodStart, until: row.periodEnd }));
    const openDays = unpaidPartsOf(month, covered).reduce(
      (total, part) => total + daysOf(part),
      0,
    );
    if (openDays === 0) return [];
    return [
      {
        staffMemberId,
        kind: 'salaries' as const,
        begins: month.from,
        ends: month.until,
        dueOn: approvableOn({ periodEnd: month.until, staffMember: { role } }),
        amountCentavos: Math.round((amountCentavos * openDays) / daysOf(month)),
        classes: 0,
        estimated: false,
      },
    ];
  });
