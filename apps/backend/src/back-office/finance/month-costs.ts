import type { PayPeriod } from '../payroll/pay-period';
import type { TrainerDay } from './month-classes';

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
  /**
   * Not voided. A repeated one belongs to the month it pays, any other to the
   * month of its date.
   */
  expenses: { amountCentavos: number; recurringExpenseId: string | null }[];
  repeated: RepeatedExpense[];
  /** The Assistants' and Coordinators' amounts in force. */
  monthlySalaries: { staffMemberId: string; amountCentavos: number }[];
  trainers: {
    /** The month's planned classes (`monthClasses`). */
    classes: number;
    classCentavos: number;
    /** Who gives them (`trainerDays`); empty while nothing is published. */
    days: TrainerDay[];
    /** Everyone paid as a Trainer, scheduled or not. */
    payees: string[];
    /**
     * Once the month is over, what the drafted statements still owe; null
     * before. A period without classes has no statement, so nothing would
     * ever take the plan's estimate for it away.
     */
    drafts: { staffMemberId: string; amountCentavos: number }[] | null;
  };
  consultations: {
    evaluationId: string;
    staffMemberId: string;
    day: Date;
    costCentavos: number;
  }[];
  /** The Salary Payments that are a cost of the month (`costInMonth`). */
  payments: {
    staffMemberId: string;
    amountCentavos: number;
    fromStatement: boolean;
  }[];
  /** The approved statements that touch the month. */
  paidPeriods: PaidPeriod[];
};

const sum = (amounts: number[]): number =>
  amounts.reduce((total, amount) => total + amount, 0);

const daysBetween = (from: Date, until: Date): number =>
  Math.max(0, (until.getTime() - from.getTime()) / dayMilliseconds);

const later = (one: Date, other: Date) => (one > other ? one : other);
const earlier = (one: Date, other: Date) => (one < other ? one : other);

// The only place that decides which month a Salary Payment is a cost of. A
// salary is approved once its period ended, so it is paid the next month: it
// stays a cost of the days it covers, and a week between two months is split
// by its days. Without a statement only its date says which month it is.
export const costInMonth = (
  payment: { amountCentavos: number; paidOn: Date; covers: PayPeriod | null },
  month: PayPeriod,
): number => {
  const { amountCentavos, paidOn, covers } = payment;
  if (covers === null) {
    return month.from <= paidOn && paidOn < month.until ? amountCentavos : 0;
  }
  const days = daysBetween(covers.from, covers.until);
  // Rounded from the period's start, so the months add up to the payment.
  const paidUpTo = (day: Date): number =>
    Math.round(
      (amountCentavos * daysBetween(covers.from, earlier(day, covers.until))) /
        days,
    );
  return paidUpTo(month.until) - paidUpTo(month.from);
};

/**
 * What a repeated expense is expected to cost a month it is not paid for: its
 * latest amount up to then. Voiding is not unmarking, so with every payment
 * voided the latest of those still says it. Null before the first one.
 */
export const expectedRepeated = (
  payments: { month: Date; amountCentavos: number; voided: boolean }[],
  month: Date,
): number | null => {
  const upTo = payments
    .filter((payment) => payment.month <= month)
    .sort((left, right) => right.month.getTime() - left.month.getTime());
  const latest = upTo.find((payment) => !payment.voided);
  if (latest === undefined) return upTo.at(0)?.amountCentavos ?? null;
  // A month paid in parts cost all of them.
  return sum(
    upTo
      .filter(
        (payment) =>
          !payment.voided && payment.month.getTime() === latest.month.getTime(),
      )
      .map((payment) => payment.amountCentavos),
  );
};

const addTo = (totals: Map<string, number>, id: string, amount: number) =>
  totals.set(id, (totals.get(id) ?? 0) + amount);

const expectedTrainers = (
  { trainers, payments }: MonthCostFacts,
  pay: {
    periodsOf: (staffMemberId: string) => PaidPeriod[];
    stillExpected: (staffMemberId: string, centavos: number) => number;
  },
): number => {
  const owed = new Map<string, number>();
  const owedInAll = () =>
    sum([...owed].map(([id, centavos]) => pay.stillExpected(id, centavos)));
  if (trainers.drafts !== null) {
    for (const draft of trainers.drafts) {
      addTo(owed, draft.staffMemberId, draft.amountCentavos);
    }
    return owedInAll();
  }
  const plannedCentavos = trainers.classes * trainers.classCentavos;
  const scheduled = new Set<string>();
  for (const { day, shares } of trainers.days) {
    for (const { staffMemberId, share } of shares) {
      scheduled.add(staffMemberId);
      const isPaid = pay
        .periodsOf(staffMemberId)
        .some((period) => period.from <= day && day < period.until);
      if (isPaid) continue;
      addTo(
        owed,
        staffMemberId,
        (plannedCentavos * share) / trainers.days.length,
      );
    }
  }
  // A substitute's statement pays classes that were planned for someone else;
  // a payment without one may be an old debt, so it counts on top. While
  // nothing is published every payment is for the plan's classes. One who also
  // has classes of her own adds the substituted ones until the other's
  // statement is approved or the month is over.
  const paidToOthersCentavos = sum(
    payments
      .filter(
        ({ staffMemberId, fromStatement }) =>
          (fromStatement || trainers.days.length === 0) &&
          trainers.payees.includes(staffMemberId) &&
          !scheduled.has(staffMemberId),
      )
      .map((payment) => payment.amountCentavos),
  );
  const expected = trainers.days.length === 0 ? plannedCentavos : owedInAll();
  return Math.max(0, Math.round(expected - paidToOthersCentavos));
};

export const monthCosts = (facts: MonthCostFacts) => {
  const { month } = facts;
  const paidIn = new Set(
    facts.expenses.map((expense) => expense.recurringExpenseId),
  );
  // A payment without a statement does not say what it pays: it is taken off
  // what is still expected of that person.
  // Each payment is used up once, also for someone owed two kinds of pay after
  // a change of role.
  const looselyPaid = new Map<string, number>();
  for (const payment of facts.payments) {
    if (payment.fromStatement) continue;
    addTo(looselyPaid, payment.staffMemberId, payment.amountCentavos);
  }
  const stillExpected = (staffMemberId: string, centavos: number): number => {
    const loose = looselyPaid.get(staffMemberId) ?? 0;
    const used = Math.min(loose, centavos);
    looselyPaid.set(staffMemberId, loose - used);
    return centavos - used;
  };
  const periodsOf = (staffMemberId: string): PaidPeriod[] =>
    facts.paidPeriods.filter(
      (period) => period.staffMemberId === staffMemberId,
    );
  // The share of the month her approved statements leave to pay. An
  // Evaluation's statement pays only that one.
  const openShare = (staffMemberId: string): number => {
    const paidDays = sum(
      periodsOf(staffMemberId)
        .filter((period) => period.evaluationId === null)
        .map((period) =>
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
      stillExpected(
        salary.staffMemberId,
        Math.round(salary.amountCentavos * openShare(salary.staffMemberId)),
      ),
    ),
  );

  const trainersCentavos = expectedTrainers(facts, {
    periodsOf,
    stillExpected,
  });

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
    addTo(
      owedByNutritionist,
      consultation.staffMemberId,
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
