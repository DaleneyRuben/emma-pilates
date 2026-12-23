import { randomUUID } from 'node:crypto';
import { BackOfficeError } from '../../src/back-office/back-office-errors';
import {
  createPrismaExpenses,
  type ExpenseInput,
} from '../../src/back-office/expenses/prisma-expenses';
import { createPrismaExpenseMonth } from '../../src/back-office/expenses/prisma-expense-month';
import { createPrismaVoidExpense } from '../../src/back-office/expenses/prisma-void-expense';
import { readMonthCosts } from '../../src/back-office/finance/month-cost-facts';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    return error instanceof BackOfficeError ? error.code : String(error);
  }
};
const civil = (text: string) => new Date(`${text}T00:00:00.000Z`);
const november = civil('2026-11-01');
const december = civil('2026-12-01');
const january = civil('2027-01-01');
const february = civil('2027-02-01');
const now = new Date('2026-12-30T15:00:00.000Z');
const centro = branchIdOf('centro');

// «Se repite cada mes» (owner, 2026-12-23) against PostgreSQL.
describe('repeated expenses (PostgreSQL)', () => {
  let world: EvaluationTestWorld;
  let rent: { id: string };
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const expenses = () => createPrismaExpenses(world.prisma, { now: () => now });
  const months = () =>
    createPrismaExpenseMonth(world.prisma, { now: () => now });
  const record = async (input: Partial<ExpenseInput>) =>
    expenses().recordExpense(
      {
        branchId: centro,
        expenseCategoryId: rent.id,
        amountCentavos: 650_000,
        incurredOn: civil('2026-11-05'),
        ...input,
      },
      await administrator(),
      randomUUID(),
    );
  const monthOf = async (month: Date) =>
    months().expenseMonth({ branchId: centro, month }, await administrator());
  const listOf = async (month: Date) =>
    (
      await expenses().listExpenses(
        { branchId: centro, month, voided: false, page: 1, pageSize: 20 },
        await administrator(),
      )
    ).items;
  const offersFor = async (expenseCategoryId: string) =>
    (
      await months().pendingExpenses(
        { branchId: centro, expenseCategoryId },
        await administrator(),
      )
    ).map((offer) => offer.month);
  const goalPart = async (month: Date) => {
    const costs = await readMonthCosts(
      world.prisma,
      {
        from: month,
        until: new Date(
          Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1),
        ),
      },
      civil('2026-12-30'),
    );
    return [
      costs.registered.expensesCentavos,
      costs.expected.repeatedExpensesCentavos,
    ];
  };

  beforeEach(async () => {
    world = await startEvaluationTestWorld();
    rent = await expenses().createExpenseCategory(
      { name: 'Alquiler' },
      await administrator(),
    );
  });

  afterEach(async () => {
    await world?.stop();
  });

  it('is pending every month after the one it was marked in', async () => {
    const marked = await record({ repeatsMonthly: true });
    expect(marked).toMatchObject({
      repeatsMonthly: true,
      recurringMonth: november,
    });
    expect((await monthOf(november)).pending).toEqual([]);
    const pending = await monthOf(december);
    expect(pending.pendingCentavos).toBe(650_000);
    expect(pending.pending).toMatchObject([
      {
        expenseCategoryName: 'Alquiler',
        expectedCentavos: 650_000,
        previousMonth: november,
      },
    ]);
    await expect(goalPart(december)).resolves.toEqual([0, 650_000]);
    // An expense without the mark repeats nothing.
    await record({ incurredOn: civil('2026-11-06'), amountCentavos: 100 });
    expect((await monthOf(december)).pending).toHaveLength(1);
  });

  it('counts January’s rent in January though it is paid on 30 December', async () => {
    await record({ repeatsMonthly: true });
    const [forDecember] = (await monthOf(december)).pending;
    const pays = (month: Date) => ({
      recurringExpenseId: forDecember.recurringExpenseId,
      month,
    });
    await record({ incurredOn: civil('2026-12-01'), pays: pays(december) });
    await record({
      incurredOn: civil('2026-12-30'),
      amountCentavos: 680_000,
      pays: pays(january),
    });
    expect((await listOf(december)).map((row) => row.incurredOn)).toEqual([
      civil('2026-12-01'),
    ]);
    expect((await listOf(january)).map((row) => row.incurredOn)).toEqual([
      civil('2026-12-30'),
    ]);
    expect(await monthOf(january)).toMatchObject({
      pending: [],
      totalCentavos: 680_000,
      byCategory: [{ expenseCategoryName: 'Alquiler', totalCentavos: 680_000 }],
    });
    await expect(goalPart(december)).resolves.toEqual([650_000, 0]);
    await expect(goalPart(january)).resolves.toEqual([680_000, 0]);
    // February expects what January cost.
    await expect(goalPart(february)).resolves.toEqual([0, 680_000]);
  });

  it('refuses a month already paid, too far ahead or in another branch', async () => {
    await record({ repeatsMonthly: true });
    const [{ recurringExpenseId }] = (await monthOf(december)).pending;
    const paying = (month: Date, rest: Partial<ExpenseInput> = {}) =>
      codeOf(
        record({
          incurredOn: civil('2026-12-30'),
          pays: { recurringExpenseId, month },
          ...rest,
        }),
      );
    await expect(paying(november)).resolves.toBe(
      'recurring_expense_not_pending',
    );
    await expect(paying(february)).resolves.toBe(
      'recurring_expense_not_pending',
    );
    await expect(
      paying(december, { branchId: branchIdOf('equipetrol') }),
    ).resolves.toBe('recurring_expense_not_found');
    // Two at once: one is recorded, the other is told.
    const race = await Promise.all([paying(december), paying(december)]);
    expect(race.sort()).toEqual(['recurring_expense_not_pending', 'resolved']);
  });

  it('is pending again when its payment is voided', async () => {
    const marked = await record({ repeatsMonthly: true });
    await createPrismaVoidExpense(world.prisma, {
      now: () => now,
    }).voidExpense({ expenseId: marked.id }, await administrator());
    expect((await monthOf(november)).pending).toHaveLength(1);
    await expect(goalPart(november)).resolves.toEqual([0, 650_000]);
    // Its category stays while it repeats, though no standing expense uses it.
    await expect(
      codeOf(
        expenses().deleteExpenseCategory(
          { expenseCategoryId: rent.id },
          await administrator(),
        ),
      ),
    ).resolves.toBe('expense_category_in_use');
    const listed = await expenses().listExpenseCategories(
      await administrator(),
    );
    expect(listed.find(({ id }) => id === rent.id)?.inUse).toBe(true);
  });

  it('stops from the month chosen, keeps what was paid, and says who', async () => {
    await record({ repeatsMonthly: true });
    const [{ recurringExpenseId }] = (await monthOf(december)).pending;
    await months().endRepeatedExpense(
      { recurringExpenseId, month: december },
      await administrator(),
    );
    expect((await monthOf(december)).pending).toEqual([]);
    await expect(goalPart(november)).resolves.toEqual([650_000, 0]);
    const audits = await world.prisma.auditRecord.findMany({
      where: { actionCode: 'expense.updated' },
      select: { metadata: true },
    });
    expect(audits).toEqual([
      { metadata: { repeatsMonthly: false, endedFrom: '2026-12-01' } },
    ]);
  });

  it('is marked and unmarked from «Editar gasto», from the next month on', async () => {
    const plain = await record({});
    const change = async (rest: {
      repeatsMonthly?: boolean;
      amountCentavos?: number;
    }) =>
      expenses().updateExpense(
        {
          expenseId: plain.id,
          expenseCategoryId: rent.id,
          amountCentavos: 650_000,
          incurredOn: civil('2026-11-05'),
          ...rest,
        },
        await administrator(),
      );
    await expect(change({ repeatsMonthly: true })).resolves.toMatchObject({
      repeatsMonthly: true,
      recurringMonth: november,
    });
    // Absent keeps it, and the corrected amount is what December expects.
    await change({ amountCentavos: 700_000 });
    expect((await monthOf(december)).pendingCentavos).toBe(700_000);
    await expect(change({ repeatsMonthly: false })).resolves.toMatchObject({
      repeatsMonthly: false,
    });
    expect((await monthOf(december)).pending).toEqual([]);
    expect(await listOf(november)).toHaveLength(1);
    await change({ repeatsMonthly: true });
    expect((await monthOf(december)).pending).toHaveLength(1);
    await expect(world.prisma.recurringExpense.count()).resolves.toBe(1);
  });

  it('follows a corrected date only while it is its one payment', async () => {
    const marked = await record({ repeatsMonthly: true });
    const moveTo = async (date: string) =>
      expenses().updateExpense(
        {
          expenseId: marked.id,
          expenseCategoryId: rent.id,
          amountCentavos: 650_000,
          incurredOn: civil(date),
        },
        await administrator(),
      );
    await expect(moveTo('2026-10-31')).resolves.toMatchObject({
      recurringMonth: civil('2026-10-01'),
    });
    const [{ recurringExpenseId }] = (await monthOf(november)).pending;
    await record({ pays: { recurringExpenseId, month: november } });
    await expect(moveTo('2026-09-30')).resolves.toMatchObject({
      recurringMonth: civil('2026-10-01'),
    });
  });

  it('stays unmarked when the date of its one payment is corrected', async () => {
    const marked = await record({ repeatsMonthly: true });
    const change = async (date: string, repeatsMonthly?: boolean) =>
      expenses().updateExpense(
        {
          expenseId: marked.id,
          expenseCategoryId: rent.id,
          amountCentavos: 650_000,
          incurredOn: civil(date),
          ...(repeatsMonthly === undefined ? {} : { repeatsMonthly }),
        },
        await administrator(),
      );
    await change('2026-11-05', false);
    await change('2026-10-31');
    expect((await monthOf(november)).pending).toEqual([]);
  });

  it('never moves its one payment to a month paid meanwhile', async () => {
    const marked = await record({ repeatsMonthly: true });
    const [{ recurringExpenseId }] = (await monthOf(december)).pending;
    await Promise.all([
      administrator().then((admin) =>
        expenses().updateExpense(
          {
            expenseId: marked.id,
            expenseCategoryId: rent.id,
            amountCentavos: 650_000,
            incurredOn: civil('2026-12-05'),
          },
          admin,
        ),
      ),
      record({ pays: { recurringExpenseId, month: december } }).catch(
        (error: unknown) => {
          if (!(error instanceof BackOfficeError)) throw error;
        },
      ),
    ]);
    const paid = await world.prisma.expense.findMany({
      where: { recurringExpenseId },
      select: { recurringMonth: true },
    });
    const months = paid.map((row) => row.recurringMonth?.toISOString());
    expect(new Set(months).size).toBe(paid.length);
  });

  it('keeps the category of a month still to pay, though it ended after it', async () => {
    const marked = await record({ repeatsMonthly: true });
    await expenses().updateExpense(
      {
        expenseId: marked.id,
        expenseCategoryId: rent.id,
        amountCentavos: 650_000,
        incurredOn: civil('2026-11-05'),
        repeatsMonthly: false,
      },
      await administrator(),
    );
    await createPrismaVoidExpense(world.prisma, {
      now: () => now,
    }).voidExpense({ expenseId: marked.id }, await administrator());
    expect((await monthOf(november)).pending).toHaveLength(1);
    const remove = async () =>
      expenses().deleteExpenseCategory(
        { expenseCategoryId: rent.id },
        await administrator(),
      );
    await expect(codeOf(remove())).resolves.toBe('expense_category_in_use');
    const [{ recurringExpenseId }] = (await monthOf(november)).pending;
    await months().endRepeatedExpense(
      { recurringExpenseId, month: november },
      await administrator(),
    );
    await expect(codeOf(remove())).resolves.toBe('resolved');
  });

  it('offers a new expense of the same category the months still to pay', async () => {
    await record({ repeatsMonthly: true });
    const other = await expenses().createExpenseCategory(
      { name: 'Luz' },
      await administrator(),
    );
    await expect(offersFor(other.id)).resolves.toEqual([]);
    await expect(offersFor(rent.id)).resolves.toEqual([december, january]);
    const [{ recurringExpenseId }] = (await monthOf(december)).pending;
    await record({
      incurredOn: civil('2026-12-02'),
      pays: { recurringExpenseId, month: december },
    });
    await expect(offersFor(rent.id)).resolves.toEqual([january]);
  });

  it('expects nothing of an archived branch', async () => {
    await record({ repeatsMonthly: true });
    await world.prisma.branch.update({
      where: { id: centro },
      data: { archivedAt: now },
    });
    await expect(goalPart(december)).resolves.toEqual([0, 0]);
  });

  it('is only the Administrator’s', async () => {
    const assistant = await world.principalOf('camila.rojas@example.com');
    const input = { branchId: centro, month: december };
    await expect(codeOf(months().expenseMonth(input, assistant))).resolves.toBe(
      'back_office_access_denied',
    );
    await expect(
      codeOf(
        months().endRepeatedExpense(
          { recurringExpenseId: randomUUID(), month: december },
          assistant,
        ),
      ),
    ).resolves.toBe('back_office_access_denied');
    await expect(
      codeOf(
        months().pendingExpenses(
          { branchId: centro, expenseCategoryId: rent.id },
          assistant,
        ),
      ),
    ).resolves.toBe('back_office_access_denied');
  });
});
