// «Se repite cada mes» (owner, 2026-12-23). The Expenses that pay a repeated
// one each say which month they pay, whatever their own date. Months are the
// first Bolivia civil day at UTC midnight (ADR-0057); money is centavos.

const dayMilliseconds = 86_400_000;
// How long before a month begins a new Expense may already be paying it.
const daysAhead = 3;

export type RepeatedPayment = {
  month: Date;
  amountCentavos: number;
  voided: boolean;
  expenseCategoryId: string;
  expenseCategoryName: string;
  detail: string | null;
};

export type RepeatedExpense = {
  id: string;
  branchId: string;
  /** The first month it is no longer expected; null while it repeats. */
  endedFrom: Date | null;
  /** Latest first. */
  payments: RepeatedPayment[];
};

export const monthOf = (day: Date): Date =>
  new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth(), 1));

export const monthAfter = (day: Date): Date =>
  new Date(Date.UTC(day.getUTCFullYear(), day.getUTCMonth() + 1, 1));

const isSame = (one: Date, other: Date) => one.getTime() === other.getTime();

/**
 * What a repeated expense is still to pay in a month: the amount, category and
 * detail of its latest payment up to then. Null when that month is paid, before
 * its first payment, and once it no longer repeats. Voiding is not unmarking:
 * with every payment voided, the latest of those still says it.
 */
export const pendingRepeated = (expense: RepeatedExpense, month: Date) => {
  if (expense.endedFrom !== null && expense.endedFrom <= month) return null;
  const upTo = expense.payments.filter((payment) => payment.month <= month);
  const standing = upTo.filter((payment) => !payment.voided);
  if (standing.some((payment) => isSame(payment.month, month))) return null;
  const latest = standing.at(0) ?? upTo.at(0);
  if (latest === undefined) return null;
  // A month paid in parts cost all of them.
  const parts = standing.filter((payment) =>
    isSame(payment.month, latest.month),
  );
  return {
    recurringExpenseId: expense.id,
    branchId: expense.branchId,
    month,
    expectedCentavos:
      parts.length === 0
        ? latest.amountCentavos
        : parts.reduce((total, part) => total + part.amountCentavos, 0),
    previousMonth: latest.voided ? null : latest.month,
    expenseCategoryId: latest.expenseCategoryId,
    expenseCategoryName: latest.expenseCategoryName,
    detail: latest.detail,
  };
};

export type PendingExpense = NonNullable<ReturnType<typeof pendingRepeated>>;

/**
 * The months a new Expense of the same category could be paying: every one
 * still to pay up to this month and, in the last days of it, the next one.
 */
export const monthsToOffer = (
  expense: RepeatedExpense,
  today: Date,
): PendingExpense[] => {
  const latest = monthOf(
    new Date(today.getTime() + daysAhead * dayMilliseconds),
  );
  const offers: PendingExpense[] = [];
  const first = expense.payments.at(-1);
  if (first === undefined) return offers;
  for (let month = first.month; month <= latest; month = monthAfter(month)) {
    const pending = pendingRepeated(expense, month);
    if (pending !== null) offers.push(pending);
  }
  return offers;
};

/** The categories a month up to `last` would still be paid in. */
export const pendingCategories = (
  expenses: readonly RepeatedExpense[],
  last: Date,
): Set<string> => {
  const categories = new Set<string>();
  for (const expense of expenses) {
    const first = expense.payments.at(-1);
    if (first === undefined) continue;
    for (let month = first.month; month <= last; month = monthAfter(month)) {
      const pending = pendingRepeated(expense, month);
      if (pending !== null) categories.add(pending.expenseCategoryId);
    }
  }
  return categories;
};
