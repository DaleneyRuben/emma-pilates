import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import {
  BackOfficeError,
  databaseCause,
  requireAdministrator,
  type BackOfficeActor,
} from '../back-office-errors';
import { civilText, recordBackOfficeAudit } from '../prisma-audit';
import { requireActiveBranch } from '../booking-references';
import { runIdempotent } from '../prisma-idempotency';
import {
  categoriesToPay,
  expensesOfMonth,
  repeatEdited,
  repeatRecorded,
} from './prisma-repeated-expenses';

type Transaction = Prisma.TransactionClient;

export type ExpenseInput = {
  branchId: string;
  expenseCategoryId: string;
  amountCentavos: number;
  incurredOn: Date;
  /** W11 A: absent on an edit keeps the current detail. */
  detail?: string | null;
  /** «Se repite cada mes». Absent on an edit keeps it as it is. */
  repeatsMonthly?: boolean;
  /** The month of a repeated expense it pays, whatever its date. */
  pays?: { recurringExpenseId: string; month: Date };
};
export type ExpenseChange = Omit<ExpenseInput, 'branchId' | 'pays'> & {
  expenseId: string;
};

export const expenseSelect = {
  id: true,
  branchId: true,
  expenseCategoryId: true,
  amountCentavos: true,
  incurredOn: true,
  detail: true,
  voidedAt: true,
  voidReason: true,
  recurringMonth: true,
  recurringExpenseId: true,
  recurringExpense: { select: { endedFrom: true } },
  expenseCategory: { select: { name: true } },
  voidedByAccount: { select: { staffMember: { select: { name: true } } } },
} satisfies Prisma.ExpenseSelect;

type ExpenseRow = Prisma.ExpenseGetPayload<{ select: typeof expenseSelect }>;

export const toExpenseView = (expense: ExpenseRow) => ({
  id: expense.id,
  branchId: expense.branchId,
  expenseCategoryId: expense.expenseCategoryId,
  expenseCategoryName: expense.expenseCategory.name,
  amountCentavos: expense.amountCentavos,
  incurredOn: expense.incurredOn,
  detail: expense.detail,
  voidedAt: expense.voidedAt,
  voidReason: expense.voidReason,
  voidedByName:
    expense.voidedByAccount === null
      ? null
      : (expense.voidedByAccount.staffMember?.name ?? ''),
  repeatsMonthly: expense.recurringExpense?.endedFrom === null,
  recurringMonth: expense.recurringMonth,
});

const translate = (error: unknown): never => {
  if (error instanceof BackOfficeError) throw error;
  const cause = databaseCause(error);
  if (cause.includes('expense_categories_normalized_name_key')) {
    throw new BackOfficeError('expense_category_name_taken');
  }
  if (cause.includes('expenses_expense_category_id_fkey')) {
    throw new BackOfficeError('expense_category_in_use');
  }
  if (cause.includes('violates check constraint') || cause.includes('23514')) {
    throw new BackOfficeError('invalid_back_office_value');
  }
  throw error;
};

// BKO-002: Expense Categories (AW15) and Branch Expenses (AW13, AW14).
export const createPrismaExpenses = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => {
  const requireValues = (input: Omit<ExpenseChange, 'expenseId'>) => {
    if (!Number.isInteger(input.amountCentavos) || input.amountCentavos < 1) {
      throw new BackOfficeError('invalid_back_office_value');
    }
    if (input.incurredOn > boliviaDate(dependencies.now())) {
      throw new BackOfficeError('date_in_future');
    }
  };

  const requireCategory = async (
    transaction: Transaction,
    expenseCategoryId: string,
  ) => {
    // FOR SHARE waits for a concurrent removal and then sees it, so an
    // Expense never lands on a category removed meanwhile.
    const category = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "back_office"."expense_categories"
      WHERE "id" = ${expenseCategoryId}::uuid AND "deleted_at" IS NULL
      FOR SHARE`;
    if (category.length === 0) {
      throw new BackOfficeError('expense_category_not_found');
    }
  };

  const audit = (
    transaction: Transaction,
    actor: BackOfficeActor,
    record: {
      actionCode: 'expense.recorded' | 'expense.updated';
      expense: { id: string; branchId: string };
      metadata: Prisma.InputJsonObject;
    },
  ) =>
    recordBackOfficeAudit(transaction, actor, {
      actionCode: record.actionCode,
      targetType: 'expense',
      targetId: record.expense.id,
      branchId: record.expense.branchId,
      metadata: record.metadata,
      occurredAt: dependencies.now(),
    });

  return {
    listExpenseCategories: async (principal: AuthenticatedPrincipal) => {
      requireAdministrator(principal);
      const toPay = await categoriesToPay(prisma, dependencies.now());
      const categories = await prisma.expenseCategory.findMany({
        where: { deletedAt: null },
        orderBy: [{ name: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          name: true,
          _count: { select: { expenses: { where: { voidedAt: null } } } },
        },
      });
      return categories.map(({ _count, ...category }) => ({
        ...category,
        inUse: _count.expenses > 0 || toPay.has(category.id),
      }));
    },

    createExpenseCategory: async (
      input: { name: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      const name = input.name.trim();
      if (name === '') throw new BackOfficeError('invalid_back_office_value');
      const now = dependencies.now();
      const category = await prisma.expenseCategory
        .create({
          data: { name, createdAt: now, updatedAt: now },
          select: { id: true, name: true },
        })
        .catch(translate);
      return { ...category, inUse: false };
    },

    // An unused label is marked removed (ADR-0086); the row lock makes an
    // Expense recorded concurrently either count as a use or be refused.
    deleteExpenseCategory: async (
      input: { expenseCategoryId: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      await prisma.$transaction(async (transaction) => {
        const locked = await transaction.$queryRaw<{ id: string }[]>`
          SELECT "id" FROM "back_office"."expense_categories"
          WHERE "id" = ${input.expenseCategoryId}::uuid AND "deleted_at" IS NULL
          FOR UPDATE`;
        if (locked.length === 0) {
          throw new BackOfficeError('expense_category_not_found');
        }
        const uses = await transaction.expense.count({
          where: {
            expenseCategoryId: input.expenseCategoryId,
            voidedAt: null,
          },
        });
        // Finding 104: an Expense that stands has it, or a repeated one is
        // still to pay in it.
        const toPay = await categoriesToPay(
          transaction,
          dependencies.now(),
          input.expenseCategoryId,
        );
        if (uses > 0 || toPay.has(input.expenseCategoryId)) {
          throw new BackOfficeError('expense_category_in_use');
        }
        await transaction.expenseCategory.update({
          where: { id: input.expenseCategoryId },
          data: { deletedAt: dependencies.now() },
        });
      });
    },

    listExpenses: async (
      query: {
        branchId: string;
        expenseCategoryId?: string;
        from?: Date;
        to?: Date;
        /** Its Expenses, a repeated one by the month it pays. */
        month?: Date;
        voided?: boolean;
        page: number;
        pageSize: number;
      },
      principal: AuthenticatedPrincipal,
    ) => {
      requireAdministrator(principal);
      const where: Prisma.ExpenseWhereInput = {
        branchId: query.branchId,
        ...(query.expenseCategoryId === undefined
          ? {}
          : { expenseCategoryId: query.expenseCategoryId }),
        incurredOn: {
          ...(query.from === undefined ? {} : { gte: query.from }),
          ...(query.to === undefined ? {} : { lte: query.to }),
        },
        ...(query.month === undefined ? {} : expensesOfMonth(query.month)),
        ...(query.voided === undefined
          ? {}
          : { voidedAt: query.voided ? { not: null } : null }),
      };
      const [rows, totalItems] = await Promise.all([
        prisma.expense.findMany({
          where,
          orderBy: [
            { incurredOn: 'desc' },
            { createdAt: 'desc' },
            { id: 'desc' },
          ],
          skip: (query.page - 1) * query.pageSize,
          take: query.pageSize,
          select: expenseSelect,
        }),
        prisma.expense.count({ where }),
      ]);
      return {
        items: rows.map(toExpenseView),
        page: query.page,
        pageSize: query.pageSize,
        totalItems,
      };
    },

    recordExpense: async (
      input: ExpenseInput,
      principal: AuthenticatedPrincipal,
      idempotencyKey: string,
    ) => {
      const actor = requireAdministrator(principal);
      requireValues(input);
      const response = await runIdempotent(
        prisma,
        {
          accountId: actor.accountId,
          command: 'record_expense',
          idempotencyKey,
          request: {
            ...input,
            incurredOn: civilText(input.incurredOn),
            ...(input.pays === undefined
              ? {}
              : {
                  pays: { ...input.pays, month: civilText(input.pays.month) },
                }),
          },
          now: dependencies.now,
        },
        async (transaction) => {
          await requireActiveBranch(transaction, input.branchId);
          await requireCategory(transaction, input.expenseCategoryId);
          const now = dependencies.now();
          const repeated = await repeatRecorded(transaction, input, {
            accountId: actor.accountId,
            now,
          });
          const expense = await transaction.expense.create({
            data: {
              branchId: input.branchId,
              expenseCategoryId: input.expenseCategoryId,
              amountCentavos: input.amountCentavos,
              incurredOn: input.incurredOn,
              detail: input.detail ?? null,
              ...repeated,
              recordedByAccountId: actor.accountId,
              createdAt: now,
              updatedAt: now,
            },
            select: expenseSelect,
          });
          await audit(transaction, actor, {
            actionCode: 'expense.recorded',
            expense,
            metadata: {
              amountCentavos: expense.amountCentavos,
              incurredOn: civilText(expense.incurredOn),
              expenseCategoryId: expense.expenseCategoryId,
              ...(expense.detail === null ? {} : { detail: expense.detail }),
              ...(expense.recurringMonth === null
                ? {}
                : { recurringMonth: civilText(expense.recurringMonth) }),
            },
          });
          const view = toExpenseView(expense);
          return {
            ...view,
            incurredOn: civilText(view.incurredOn),
            recurringMonth:
              view.recurringMonth === null
                ? null
                : civilText(view.recurringMonth),
          };
        },
      ).catch(translate);
      return {
        ...response,
        incurredOn: new Date(`${response.incurredOn}T00:00:00Z`),
        // Absent in a response stored before «Se repite cada mes».
        recurringMonth: response.recurringMonth
          ? new Date(`${response.recurringMonth}T00:00:00Z`)
          : null,
      };
    },

    // The Branch never changes (BKO-001 D11); only changed fields are audited.
    updateExpense: async (
      input: ExpenseChange,
      principal: AuthenticatedPrincipal,
    ) => {
      const actor = requireAdministrator(principal);
      requireValues(input);
      const expense = await prisma
        .$transaction(async (transaction) => {
          // Two edits at once never mark it twice.
          await transaction.$queryRaw`
            SELECT "id" FROM "back_office"."expenses"
            WHERE "id" = ${input.expenseId}::uuid
            FOR UPDATE`;
          const previous = await transaction.expense.findUnique({
            where: { id: input.expenseId },
            select: expenseSelect,
          });
          if (previous === null) {
            throw new BackOfficeError('expense_not_found');
          }
          // Finding 104: an eliminated Expense is read-only.
          if (previous.voidedAt !== null) {
            throw new BackOfficeError('expense_voided');
          }
          await requireCategory(transaction, input.expenseCategoryId);
          const repeated = await repeatEdited(transaction, {
            previous,
            incurredOn: input.incurredOn,
            repeatsMonthly: input.repeatsMonthly,
            accountId: actor.accountId,
            now: dependencies.now(),
          });
          const updated = await transaction.expense
            .update({
              where: { id: previous.id, voidedAt: null },
              data: {
                expenseCategoryId: input.expenseCategoryId,
                amountCentavos: input.amountCentavos,
                incurredOn: input.incurredOn,
                ...(input.detail === undefined ? {} : { detail: input.detail }),
                ...repeated.data,
                updatedAt: dependencies.now(),
              },
              select: expenseSelect,
            })
            .catch((error: unknown) => {
              // Voided meanwhile: the row no longer matches.
              if ((error as { code?: string }).code === 'P2025') {
                throw new BackOfficeError('expense_voided');
              }
              throw error;
            });
          const metadata: Record<string, string | number | boolean | null> = {
            ...repeated.metadata,
          };
          if (previous.expenseCategoryId !== updated.expenseCategoryId) {
            metadata.previousExpenseCategoryId = previous.expenseCategoryId;
            metadata.expenseCategoryId = updated.expenseCategoryId;
          }
          if (previous.amountCentavos !== updated.amountCentavos) {
            metadata.previousAmountCentavos = previous.amountCentavos;
            metadata.amountCentavos = updated.amountCentavos;
          }
          if (previous.incurredOn.getTime() !== updated.incurredOn.getTime()) {
            metadata.previousIncurredOn = civilText(previous.incurredOn);
            metadata.incurredOn = civilText(updated.incurredOn);
          }
          if (previous.detail !== updated.detail) {
            metadata.previousDetail = previous.detail;
            metadata.detail = updated.detail;
          }
          if (Object.keys(metadata).length > 0) {
            await audit(transaction, actor, {
              actionCode: 'expense.updated',
              expense: updated,
              metadata,
            });
          }
          return updated;
        })
        .catch(translate);
      return toExpenseView(expense);
    },
  };
};

export type Expenses = ReturnType<typeof createPrismaExpenses>;
