import { monthOf, monthPeriod, type PayPeriod } from '../payroll/pay-period';

// What a month costs (owner, 2026-12-23): what is registered, plus what is
// expected and not paid yet. The real one takes the place of the expected
// one, never both. An expense counts in its month (`expensesOfMonth`); the
// pay of the staff counts in the month it is PAID, so it is expected in the
// month it can first be paid. Money is centavos; dates are Bolivia civil
// dates at UTC midnight (ADR-0057).

export type StaffDueKind = 'salaries' | 'trainers' | 'nutritionist';

/** Pay someone is owed for a period (staff-dues.ts). */
export type StaffDue = {
  staffMemberId: string;
  kind: StaffDueKind;
  /** The period's first day. */
  begins: Date;
  /** The day after its last. */
  ends: Date;
  /** The first day it can be paid. */
  dueOn: Date;
  amountCentavos: number;
  /** A Trainer's classes in it. */
  classes: number;
  /** The period is not over, so its classes are the published ones. */
  estimated: boolean;
  /**
   * Its statement was paid that day for less than its total: the amount is
   * what was missing, which only an advance made by then explains. It is not
   * owed any more.
   */
  settledOn?: Date;
};

export type StaffPayment = {
  staffMemberId: string;
  kind: StaffDueKind;
  paidOn: Date;
  amountCentavos: number;
  /** Made by hand: no statement says which pay it is. */
  loose: boolean;
};

export type MonthCostFacts = {
  month: PayPeriod;
  today: Date;
  /** Not voided (`expensesOfMonth`). */
  expenses: { amountCentavos: number }[];
  /** The repeated ones the month does not have yet (`pendingRepeated`). */
  repeated: { amountCentavos: number }[];
  /** Everything not paid by a statement, of this month and of others. */
  dues: StaffDue[];
  /** Of any month; only the month's count as registered. */
  payments: StaffPayment[];
};

const sum = (amounts: number[]): number =>
  amounts.reduce((total, amount) => total + amount, 0);

const isIn = (day: Date, month: PayPeriod): boolean =>
  month.from <= day && day < month.until;

// The only place that decides which month a pay still owed is expected in: the
// one it can be paid in and, once that is over, the current one. So a late
// salary never disappears, and never counts in two months.
const expectedIn = (due: StaffDue, month: PayPeriod, today: Date): boolean => {
  const current = monthPeriod(today).from;
  return isIn(due.dueOn < current ? current : due.dueOn, month);
};

/**
 * What the payments made by hand leave to pay. Each covers that person's
 * oldest pay already begun that day, then the next, and is used up once.
 */
const afterLoosePayments = (
  dues: StaffDue[],
  payments: StaffPayment[],
): StaffDue[] => {
  const owed = [...dues]
    .sort((one, other) => one.begins.getTime() - other.begins.getTime())
    .map((due) => ({ ...due }));
  const byHand = payments
    .filter((payment) => payment.loose)
    .sort((one, other) => one.paidOn.getTime() - other.paidOn.getTime());
  for (const payment of byHand) {
    let left = payment.amountCentavos;
    for (const due of owed) {
      if (
        due.staffMemberId !== payment.staffMemberId ||
        due.begins > payment.paidOn ||
        (due.settledOn !== undefined && due.settledOn < payment.paidOn)
      ) {
        continue;
      }
      const used = Math.min(left, due.amountCentavos);
      due.amountCentavos -= used;
      left -= used;
    }
  }
  return owed.filter(
    (due) => due.amountCentavos > 0 && due.settledOn === undefined,
  );
};

/** The months some days are in, each once, oldest first. */
export const distinctMonths = (days: Date[]): Date[] =>
  [...new Set(days.map((day) => monthOf(day).getTime()))]
    .sort((one, other) => one - other)
    .map((time) => new Date(time));

const lastDayOf = (due: StaffDue): Date =>
  new Date(due.ends.getTime() - 86_400_000);

const monthsOf = (dues: StaffDue[]): Date[] =>
  distinctMonths(dues.map((due) => due.begins));

export const monthCosts = (facts: MonthCostFacts) => {
  const { month, today } = facts;
  const owed = afterLoosePayments(facts.dues, facts.payments);
  const expectedDues = owed.filter((due) => expectedIn(due, month, today));
  const of = (kind: StaffDueKind) =>
    expectedDues.filter((due) => due.kind === kind);
  const owedTo = (kind: StaffDueKind) =>
    sum(of(kind).map((due) => due.amountCentavos));

  const registered = {
    expensesCentavos: sum(facts.expenses.map((row) => row.amountCentavos)),
    salariesCentavos: sum(
      facts.payments
        .filter((payment) => isIn(payment.paidOn, month))
        .map((payment) => payment.amountCentavos),
    ),
  };
  const expected = {
    repeatedExpensesCentavos: sum(
      facts.repeated.map((row) => row.amountCentavos),
    ),
    salariesCentavos: owedTo('salaries'),
    trainersCentavos: owedTo('trainers'),
    nutritionistCentavos: owedTo('nutritionist'),
  };

  const classes = of('trainers');
  // A week of two months names neither.
  const classMonths = distinctMonths(
    classes.flatMap((due) => [due.begins, lastDayOf(due)]),
  );
  const estimated = classes.some((due) => due.estimated);
  return {
    registered,
    expected,
    totalCentavos: sum([
      ...Object.values(registered),
      ...Object.values(expected),
    ]),
    unpaidClasses: {
      count: sum(classes.map((due) => due.classes)),
      estimated,
      /** «73 clases de octubre»: all of one month, and over. */
      month: !estimated && classMonths.length === 1 ? classMonths[0] : null,
    },
    unpaidSalaryMonths: monthsOf(of('salaries')),
    unpaidConsultations: of('nutritionist').length,
    // The published classes or a consultation alone are no goal: something of the studio's own
    // has to be registered or owed first.
    known:
      registered.expensesCentavos > 0 ||
      facts.payments.some(
        (payment) =>
          payment.kind !== 'nutritionist' && isIn(payment.paidOn, month),
      ) ||
      expected.repeatedExpensesCentavos > 0 ||
      expectedDues.some((due) => !due.estimated && due.kind !== 'nutritionist'),
  };
};

/**
 * The opening month: the pay it earns is all paid later, and none from before
 * is paid or owed, so its goal is lower than those that follow.
 */
export const payStartsNextMonth = (
  facts: Pick<MonthCostFacts, 'month' | 'today' | 'dues'> & {
    /** The month's payments: when what each one pays began, if it says so. */
    paidBegins: (Date | null)[];
  },
): boolean => {
  const { month, today } = facts;
  if (!isIn(today, month)) return false;
  const dues = facts.dues.filter(
    (due) => due.kind !== 'nutritionist' && due.settledOn === undefined,
  );
  return (
    dues.some(
      (due) =>
        due.kind === 'salaries' &&
        isIn(due.begins, month) &&
        due.dueOn >= month.until,
    ) &&
    !dues.some((due) => due.begins < month.from) &&
    !facts.paidBegins.some((begins) => begins === null || begins < month.from)
  );
};
