import type { PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { requireAdministrator } from '../back-office-errors';
import { civilText, recordBackOfficeAudit } from '../prisma-audit';
import {
  expensesOfMonth,
  lockPendingExpense,
  readRepeatedExpenses,
  stopRepeating,
} from './prisma-repeated-expenses';
import { monthsToOffer, pendingRepeated } from './repeated-expenses';

// «Se repite cada mes» in Gastos (owner, 2026-12-23): what a Branch's month
// has paid and still has to pay, and «Ya no se repite».
export const createPrismaExpenseMonth = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => ({
  expenseMonth: async (
    query: { branchId: string; month: Date },
    principal: AuthenticatedPrincipal,
  ) => {
    requireAdministrator(principal);
    const { branchId, month } = query;
    const [repeated, expenses] = await Promise.all([
      readRepeatedExpenses(prisma, { expenses: { some: { branchId } } }),
      prisma.expense.findMany({
        where: { branchId, voidedAt: null, ...expensesOfMonth(month) },
        select: {
          amountCentavos: true,
          expenseCategoryId: true,
          expenseCategory: { select: { name: true } },
        },
      }),
    ]);
    const pending = repeated
      .flatMap((expense) => pendingRepeated(expense, month) ?? [])
      .sort((one, other) => other.expectedCentavos - one.expectedCentavos);
    const totals = new Map<
      string,
      {
        expenseCategoryId: string;
        expenseCategoryName: string;
        totalCentavos: number;
      }
    >();
    for (const expense of expenses) {
      const total = totals.get(expense.expenseCategoryId) ?? {
        expenseCategoryId: expense.expenseCategoryId,
        expenseCategoryName: expense.expenseCategory.name,
        totalCentavos: 0,
      };
      total.totalCentavos += expense.amountCentavos;
      totals.set(expense.expenseCategoryId, total);
    }
    return {
      month,
      pending,
      pendingCentavos: pending.reduce(
        (total, expense) => total + expense.expectedCentavos,
        0,
      ),
      totalCentavos: expenses.reduce(
        (total, expense) => total + expense.amountCentavos,
        0,
      ),
      byCategory: [...totals.values()].sort((one, other) =>
        one.expenseCategoryName.localeCompare(other.expenseCategoryName, 'es'),
      ),
    };
  },

  /** «¿Es el alquiler de noviembre?»: what a new Expense could be paying. */
  pendingExpenses: async (
    query: { branchId: string; expenseCategoryId: string },
    principal: AuthenticatedPrincipal,
  ) => {
    requireAdministrator(principal);
    const repeated = await readRepeatedExpenses(prisma, {
      expenses: { some: { branchId: query.branchId } },
    });
    const today = boliviaDate(dependencies.now());
    return repeated
      .flatMap((expense) => monthsToOffer(expense, today))
      .filter((offer) => offer.expenseCategoryId === query.expenseCategoryId)
      .sort((one, other) => one.month.getTime() - other.month.getTime());
  },

  /** «Ya no se repite»: from that month on; what was paid stays. */
  endRepeatedExpense: async (
    input: { recurringExpenseId: string; month: Date },
    principal: AuthenticatedPrincipal,
  ): Promise<void> => {
    const actor = requireAdministrator(principal);
    await prisma.$transaction(async (transaction) => {
      await lockPendingExpense(transaction, input);
      const now = dependencies.now();
      await stopRepeating(transaction, {
        recurringExpenseId: input.recurringExpenseId,
        from: input.month,
        accountId: actor.accountId,
        now,
      });
      const latest = await transaction.expense.findFirstOrThrow({
        where: { recurringExpenseId: input.recurringExpenseId },
        orderBy: [{ recurringMonth: 'desc' }, { createdAt: 'desc' }],
        select: { id: true, branchId: true },
      });
      await recordBackOfficeAudit(transaction, actor, {
        actionCode: 'expense.updated',
        targetType: 'expense',
        targetId: latest.id,
        branchId: latest.branchId,
        metadata: { repeatsMonthly: false, endedFrom: civilText(input.month) },
        occurredAt: now,
      });
    });
  },
});

export type ExpenseMonth = ReturnType<typeof createPrismaExpenseMonth>;
