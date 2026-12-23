import { monthOf, type PayPeriod } from '../payroll/pay-period';

// What a month costs (owner, 2026-12-23): what is registered, plus what is
// expected and not paid yet. The real one takes the place of the expected
// one, never both. Money is centavos; dates are Bolivia civil dates at UTC
// midnight (ADR-0057).

const dayMilliseconds = 86_400_000;

export type RepeatedExpense = {
  id: string;
  /** The first month it is no longer expected; null while it repeats. */
  endedFrom: Date | null;
  /** `expectedRepeated` of its payments. */
  latestCentavos: number | null;
};

export type PaidPeriod = {
  staffMemberId: string;
  from: Date;
  until: Date;
  /** A Nutritionist's statement for one Evaluation. */
  evaluationId: string | null;
};

export type MonthCostFacts = {
  month: PayPeriod;
  /** Not voided, dated in the month. */
  expenses: { amountCentavos: number; recurringExpenseId: string | null }[];
  repeated: RepeatedExpense[];
  /** The Assistants' and Coordinators' amounts in force. */
  monthlySalaries: { staffMemberId: string; amountCentavos: number }[];
  trainers: {
    /** The month's planned classes (`monthClasses`). */
    classes: number;
    classCentavos: number;
    /** Who gives the published week; empty while nothing is published. */
    week: { staffMemberId: string; classesPerWeek: number }[];
  };
  consultations: {
    evaluationId: string;
    staffMemberId: string;
    day: Date;
    costCentavos: number;
  }[];
  /** The Salary Payments that are a cost of the month (`costMonthOf`). */
  payments: {
    staffMemberId: string;
    amountCentavos: number;
    fromStatement: boolean;
  }[];
  /** The approved statements that touch the month. */
  paidPeriods: PaidPeriod[];
};

// A salary is approved once its period ended, so it is paid the next month:
// it stays a cost of the month it covers. Without a statement only its date
// says which month it is.
export const costMonthOf = (payment: {
  paidOn: Date;
  statementMonth: Date | null;
}): Date => payment.statementMonth ?? monthOf(payment.paidOn);

/** The latest amount before the month, voided ones aside; null with none. */
export const expectedRepeated = (
  payments: { incurredOn: Date; amountCentavos: number; voided: boolean }[],
  monthStart: Date,
): number | null =>
  payments
    .filter((payment) => !payment.voided && payment.incurredOn < monthStart)
    .reduce<(typeof payments)[number] | null>(
      (latest, payment) =>
        latest === null || payment.incurredOn >= latest.incurredOn
          ? payment
          : latest,
      null,
    )?.amountCentavos ?? null;

const sum = (amounts: number[]): number =>
  amounts.reduce((total, amount) => total + amount, 0);

const daysBetween = (from: Date, until: Date): number =>
  Math.max(0, (until.getTime() - from.getTime()) / dayMilliseconds);

const later = (one: Date, other: Date) => (one > other ? one : other);
const earlier = (one: Date, other: Date) => (one < other ? one : other);

export const monthCosts = (facts: MonthCostFacts) => {
  const { month } = facts;
  const paidIn = new Set(
    facts.expenses.map((expense) => expense.recurringExpenseId),
  );
  // A payment without a statement does not say what it pays: it is taken off
  // what is still expected of that person.
  const looselyPaid = (staffMemberId: string): number =>
    sum(
      facts.payments
        .filter(
          (payment) =>
            !payment.fromStatement && payment.staffMemberId === staffMemberId,
        )
        .map((payment) => payment.amountCentavos),
    );
  const stillExpected = (staffMemberId: string, centavos: number): number =>
    Math.max(0, centavos - looselyPaid(staffMemberId));
  const periodsOf = (staffMemberId: string): PaidPeriod[] =>
    facts.paidPeriods.filter(
      (period) => period.staffMemberId === staffMemberId,
    );
  // The share of the month her approved statements leave to pay.
  const openShare = (staffMemberId: string): number => {
    const paidDays = sum(
      periodsOf(staffMemberId).map((period) =>
        daysBetween(
          later(period.from, month.from),
          earlier(period.until, month.until),
        ),
      ),
    );
    return Math.max(0, 1 - paidDays / daysBetween(month.from, month.until));
  };

  const repeatedExpensesCentavos = sum(
    facts.repeated
      .filter(
        (repeated) =>
          !paidIn.has(repeated.id) &&
          (repeated.endedFrom === null || repeated.endedFrom > month.from),
      )
      .map((repeated) => repeated.latestCentavos ?? 0),
  );

  const salariesCentavos = sum(
    facts.monthlySalaries.map((salary) =>
      periodsOf(salary.staffMemberId).length > 0
        ? 0
        : stillExpected(salary.staffMemberId, salary.amountCentavos),
    ),
  );

  const plannedCentavos = facts.trainers.classes * facts.trainers.classCentavos;
  const perWeek = sum(facts.trainers.week.map((row) => row.classesPerWeek));
  const trainersCentavos =
    perWeek === 0
      ? plannedCentavos
      : Math.round(
          sum(
            facts.trainers.week.map((row) =>
              stillExpected(
                row.staffMemberId,
                (plannedCentavos *
                  row.classesPerWeek *
                  openShare(row.staffMemberId)) /
                  perWeek,
              ),
            ),
          ),
        );

  const isPaid = (
    consultation: MonthCostFacts['consultations'][number],
  ): boolean =>
    periodsOf(consultation.staffMemberId).some((period) =>
      period.evaluationId === null
        ? period.from <= consultation.day && consultation.day < period.until
        : period.evaluationId === consultation.evaluationId,
    );
  const owedByNutritionist = new Map<string, number>();
  for (const consultation of facts.consultations) {
    if (isPaid(consultation)) continue;
    owedByNutritionist.set(
      consultation.staffMemberId,
      (owedByNutritionist.get(consultation.staffMemberId) ?? 0) +
        consultation.costCentavos,
    );
  }
  const nutritionistCentavos = sum(
    [...owedByNutritionist].map(([staffMemberId, centavos]) =>
      stillExpected(staffMemberId, centavos),
    ),
  );

  const registered = {
    expensesCentavos: sum(facts.expenses.map((row) => row.amountCentavos)),
    salariesCentavos: sum(facts.payments.map((row) => row.amountCentavos)),
  };
  const expected = {
    repeatedExpensesCentavos,
    salariesCentavos,
    trainersCentavos,
    nutritionistCentavos,
  };
  return {
    registered,
    expected,
    totalCentavos: sum([
      ...Object.values(registered),
      ...Object.values(expected),
    ]),
    // The planned classes alone are no goal: something of the studio's own
    // has to be registered or configured first.
    known:
      registered.expensesCentavos > 0 ||
      registered.salariesCentavos > 0 ||
      repeatedExpensesCentavos > 0 ||
      facts.monthlySalaries.length > 0,
  };
};

export type MonthCosts = ReturnType<typeof monthCosts>;
