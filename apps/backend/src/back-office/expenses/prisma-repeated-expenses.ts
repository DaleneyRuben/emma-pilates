import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { BackOfficeError } from '../back-office-errors';
import { civilText } from '../prisma-audit';
import {
  monthAfter,
  monthOf,
  pendingCategories,
  pendingRepeated,
  type RepeatedExpense,
} from './repeated-expenses';

type Transaction = Prisma.TransactionClient;

/**
 * The Expenses a month has: a repeated one belongs to the month it pays, any
 * other to the month of its date. Only Informes › Dinero goes by the date the
 * money left on, for all of them.
 */
export const expensesOfMonth = (month: Date) =>
  ({
    OR: [
      { recurringExpenseId: { not: null }, recurringMonth: month },
      {
        recurringExpenseId: null,
        incurredOn: { gte: month, lt: monthAfter(month) },
      },
    ],
  }) satisfies Prisma.ExpenseWhereInput;

export const readRepeatedExpenses = async (
  database: Transaction | PrismaClient,
  where: Prisma.RecurringExpenseWhereInput,
): Promise<RepeatedExpense[]> => {
  const rows = await database.recurringExpense.findMany({
    where,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      endedFrom: true,
      expenses: {
        orderBy: [
          { recurringMonth: 'desc' },
          { incurredOn: 'desc' },
          { createdAt: 'desc' },
        ],
        select: {
          branchId: true,
          recurringMonth: true,
          amountCentavos: true,
          voidedAt: true,
          expenseCategoryId: true,
          expenseCategory: { select: { name: true } },
          detail: true,
        },
      },
    },
  });
  return rows.flatMap(({ expenses, ...repeated }) => {
    const first = expenses.at(0);
    if (first === undefined) return [];
    return [
      {
        ...repeated,
        // Every payment is of the same Branch: an Expense never changes it.
        branchId: first.branchId,
        payments: expenses.flatMap((expense) =>
          expense.recurringMonth === null
            ? []
            : [
                {
                  month: expense.recurringMonth,
                  amountCentavos: expense.amountCentavos,
                  voided: expense.voidedAt !== null,
                  expenseCategoryId: expense.expenseCategoryId,
                  expenseCategoryName: expense.expenseCategory.name,
                  detail: expense.detail,
                },
              ],
        ),
      },
    ];
  });
};

/**
 * The categories a repeated expense still needs, as far ahead as Gastos goes:
 * its pending month is paid in that category, so it cannot be deleted.
 */
export const categoriesToPay = async (
  database: Transaction | PrismaClient,
  now: Date,
  expenseCategoryId?: string,
) =>
  pendingCategories(
    await readRepeatedExpenses(
      database,
      expenseCategoryId === undefined
        ? {}
        : { expenses: { some: { expenseCategoryId } } },
    ),
    monthAfter(boliviaDate(now)),
  );

// The second of two changes of one series waits here and then sees the first.
const lockRepeated = (transaction: Transaction, id: string) =>
  transaction.$queryRaw`
    SELECT "id" FROM "back_office"."recurring_expenses"
    WHERE "id" = ${id}::uuid
    FOR UPDATE`;

/** What a repeated expense is still to pay in `month`, held until commit. */
export const lockPendingExpense = async (
  transaction: Transaction,
  input: { recurringExpenseId: string; month: Date; branchId?: string },
) => {
  await lockRepeated(transaction, input.recurringExpenseId);
  const [repeated] = await readRepeatedExpenses(transaction, {
    id: input.recurringExpenseId,
  });
  if (
    repeated === undefined ||
    (input.branchId !== undefined && repeated.branchId !== input.branchId)
  ) {
    throw new BackOfficeError('recurring_expense_not_found');
  }
  const pending = pendingRepeated(repeated, input.month);
  if (pending === null) {
    throw new BackOfficeError('recurring_expense_not_pending');
  }
  return pending;
};

const startRepeating = async (
  transaction: Transaction,
  record: { accountId: string; incurredOn: Date; now: Date },
) => {
  const { id } = await transaction.recurringExpense.create({
    data: { createdByAccountId: record.accountId, createdAt: record.now },
    select: { id: true },
  });
  return {
    recurringExpenseId: id,
    recurringMonth: monthOf(record.incurredOn),
  };
};

/** «Registrar pago» pays one month of a repeated one; the mark starts one. */
export const repeatRecorded = async (
  transaction: Transaction,
  input: {
    branchId: string;
    incurredOn: Date;
    repeatsMonthly?: boolean;
    pays?: { recurringExpenseId: string; month: Date };
  },
  by: { accountId: string; now: Date },
) => {
  if (input.pays === undefined) {
    return input.repeatsMonthly === true
      ? startRepeating(transaction, { ...by, incurredOn: input.incurredOn })
      : {};
  }
  const { recurringExpenseId, month } = input.pays;
  // One month ahead at most, as far as Gastos goes.
  if (month > monthAfter(boliviaDate(by.now))) {
    throw new BackOfficeError('recurring_expense_not_pending');
  }
  await lockPendingExpense(transaction, {
    recurringExpenseId,
    month,
    branchId: input.branchId,
  });
  return { recurringExpenseId, recurringMonth: month };
};

export const stopRepeating = (
  transaction: Transaction,
  record: {
    recurringExpenseId: string;
    from: Date;
    accountId: string;
    now: Date;
  },
) =>
  transaction.recurringExpense.update({
    where: { id: record.recurringExpenseId },
    data: {
      endedFrom: record.from,
      endedByAccountId: record.accountId,
      endedAt: record.now,
    },
  });

/**
 * «Editar gasto»: the mark ticked or unticked, from the month after the one
 * the Expense pays. Answers what changes in the Expense and its audit.
 */
export const repeatEdited = async (
  transaction: Transaction,
  edit: {
    previous: {
      recurringExpenseId: string | null;
      recurringMonth: Date | null;
      incurredOn: Date;
      recurringExpense: { endedFrom: Date | null } | null;
    };
    incurredOn: Date;
    /** Absent keeps it as it is. */
    repeatsMonthly?: boolean;
    accountId: string;
    now: Date;
  },
): Promise<{
  data: { recurringExpenseId?: string; recurringMonth?: Date };
  metadata: Record<string, string | boolean>;
}> => {
  const { previous, repeatsMonthly, accountId, now } = edit;
  const { recurringExpenseId, recurringMonth } = previous;
  if (recurringExpenseId === null || recurringMonth === null) {
    if (repeatsMonthly !== true) return { data: {}, metadata: {} };
    return {
      data: await startRepeating(transaction, {
        accountId,
        incurredOn: edit.incurredOn,
        now,
      }),
      metadata: { repeatsMonthly: true },
    };
  }
  // The first payment took its month from its date, so a corrected date
  // corrects the month too, until another payment settles which is which.
  await lockRepeated(transaction, recurringExpenseId);
  const payments = await transaction.expense.count({
    where: { recurringExpenseId },
  });
  const moves =
    payments === 1 &&
    previous.incurredOn.getTime() !== edit.incurredOn.getTime();
  const month = moves ? monthOf(edit.incurredOn) : recurringMonth;
  const data = { recurringMonth: month };
  const endedFrom = previous.recurringExpense?.endedFrom ?? null;
  const repeated = endedFrom === null;
  if (repeatsMonthly === undefined || repeatsMonthly === repeated) {
    // Unmarked from the month after this one, it stays so as the month moves.
    if (endedFrom?.getTime() === monthAfter(recurringMonth).getTime()) {
      await transaction.recurringExpense.update({
        where: { id: recurringExpenseId },
        data: { endedFrom: monthAfter(month) },
      });
    }
    return { data, metadata: {} };
  }
  if (repeatsMonthly) {
    await transaction.recurringExpense.update({
      where: { id: recurringExpenseId },
      data: { endedFrom: null, endedByAccountId: null, endedAt: null },
    });
    return { data, metadata: { repeatsMonthly: true } };
  }
  const from = monthAfter(month);
  await stopRepeating(transaction, {
    recurringExpenseId,
    from,
    accountId,
    now,
  });
  return {
    data,
    metadata: { repeatsMonthly: false, endedFrom: civilText(from) },
  };
};
