import { randomUUID } from 'node:crypto';
import { createPrismaExpenses } from '../../src/back-office/expenses/prisma-expenses';
import { createPrismaVoidExpense } from '../../src/back-office/expenses/prisma-void-expense';
import { readMonthCosts } from '../../src/back-office/finance/month-cost-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import { coordinatorMonthFacts } from '../../src/back-office/payroll/coordinator-pay-facts';
import { createPrismaPayStatements } from '../../src/back-office/payroll/prisma-pay-statements';
import { salariedMonthFacts } from '../../src/back-office/payroll/salaried-pay-facts';
import { trainerMonthFacts } from '../../src/back-office/payroll/trainer-pay-facts';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const civil = (text: string) => new Date(`${text}T00:00:00.000Z`);
const february = { from: civil('2027-02-01'), until: civil('2027-03-01') };
const march = { from: civil('2027-03-01'), until: civil('2027-04-01') };
const april = { from: civil('2027-04-01'), until: civil('2027-05-01') };
const now = new Date('2027-03-10T15:00:00.000Z');

const camila = deterministicId('staff-member:camila');
const carolina = deterministicId('staff-member:carolina');
const emma = deterministicId('staff-member:emma');
// The fixtures already pay the Coordinator a base of Bs 3.500 and the
// Assistant (Camila) Bs 2.800.
const coordinatorCentavos = 350_000;
const assistantCentavos = 280_000;

// The month's costs read from PostgreSQL: what is registered, and what is
// expected until it is paid. The pay of the staff counts in the month it is
// paid (owner, 2026-12-23).
describe('the costs of a month (PostgreSQL)', () => {
  let world: EvaluationTestWorld;
  const administrator = () => world.principalOf('paola.mendoza@example.com');
  const costs = (
    month: { from: Date; until: Date },
    today = civil('2027-02-10'),
  ) => readMonthCosts(world.prisma, month, today);

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  const pay = async (input: {
    staffMemberId: string;
    amountCentavos: number;
    paidOn: string;
    statement?: { from: string; until: string };
  }) => {
    const { accountId } = await administrator();
    const payment = await world.prisma.salaryPayment.create({
      data: {
        staffMemberId: input.staffMemberId,
        amountCentavos: input.amountCentavos,
        paidOn: civil(input.paidOn),
        recordedByAccountId: accountId,
      },
      select: { id: true },
    });
    if (input.statement === undefined) return payment.id;
    await world.prisma.payStatement.create({
      data: {
        staffMemberId: input.staffMemberId,
        month: civil(`${input.statement.from.slice(0, 7)}-01`),
        periodStart: civil(input.statement.from),
        periodEnd: civil(input.statement.until),
        state: 'APPROVED',
        totalCentavos: input.amountCentavos,
        salaryPaymentId: payment.id,
        approvedByAccountId: accountId,
        approvedAt: now,
      },
    });
    return payment.id;
  };

  // A statement still to pay, as the worker drafts it.
  const draft = (input: {
    staffMemberId: string;
    from: string;
    until: string;
    totalCentavos: number;
  }) =>
    world.prisma.payStatement.create({
      data: {
        staffMemberId: input.staffMemberId,
        month: civil(`${input.from.slice(0, 7)}-01`),
        periodStart: civil(input.from),
        periodEnd: civil(input.until),
        state: 'DRAFT',
        totalCentavos: input.totalCentavos,
        lines: {
          create: [
            {
              kind: 'CLASS',
              detail: 'Mat · 2 alumnas',
              amountCentavos: input.totalCentavos,
              position: 0,
              createdAt: now,
            },
          ],
        },
      },
      select: { id: true },
    });

  it('expects the salaries of the month before, and this month’s in the next', async () => {
    const result = await costs(february);
    expect(result.known).toBe(true);
    expect(result.expected.salariesCentavos).toBe(
      coordinatorCentavos + assistantCentavos,
    );
    expect(result.unpaidSalaryMonths).toEqual([civil('2027-01-01')]);
    expect(result.payStartsNextMonth).toBe(false);
    expect(result.registered).toEqual({
      expensesCentavos: 0,
      salariesCentavos: 0,
    });
    // February's own are the next month's.
    const next = await costs(march, civil('2027-03-01'));
    expect(next.unpaidSalaryMonths).toEqual([civil('2027-02-01')]);
  });

  it('counts an expense in the month of its date, until it is voided', async () => {
    const admin = await administrator();
    const expenses = createPrismaExpenses(world.prisma, { now: () => now });
    const category = await expenses.createExpenseCategory(
      { name: `Alquiler ${randomUUID().slice(0, 6)}` },
      admin,
    );
    // Registered in March for the last day of February.
    const recorded = await expenses.recordExpense(
      {
        branchId: branchIdOf('centro'),
        expenseCategoryId: category.id,
        amountCentavos: 850_000,
        incurredOn: civil('2027-02-28'),
      },
      admin,
      randomUUID(),
    );
    expect((await costs(february)).registered.expensesCentavos).toBe(850_000);
    expect((await costs(march)).registered.expensesCentavos).toBe(0);

    await createPrismaVoidExpense(world.prisma, {
      now: () => now,
    }).voidExpense({ expenseId: recorded.id }, admin);
    expect((await costs(february)).registered.expensesCentavos).toBe(0);
  });

  it('counts a salary once, in the month it is paid', async () => {
    await pay({
      staffMemberId: camila,
      amountCentavos: 270_000,
      paidOn: '2027-03-02',
      statement: { from: '2027-02-01', until: '2027-03-01' },
    });
    const today = civil('2027-03-10');
    const covered = await costs(february, today);
    expect(covered.registered.salariesCentavos).toBe(0);
    // A month that is over expects no pay: what is late is the current one's.
    expect(covered.expected.salariesCentavos).toBe(0);
    const paid = await costs(march, today);
    expect(paid.registered.salariesCentavos).toBe(270_000);
    // Hers is paid and the Coordinator's is not: both are February's.
    expect(paid.salaryMonths).toEqual([february.from]);
    expect(paid.expected.salariesCentavos).toBe(coordinatorCentavos);
  });

  it('takes one paid by hand for the oldest one owed, then the next', async () => {
    // The worker drafted February's, which stays unpaid.
    await draft({
      staffMemberId: carolina,
      from: '2027-02-01',
      until: '2027-03-01',
      totalCentavos: coordinatorCentavos,
    });
    await pay({
      staffMemberId: carolina,
      amountCentavos: coordinatorCentavos,
      paidOn: '2027-03-25',
    });
    // February's, the oldest one she is owed, is the one it pays.
    const marchPaid = await costs(march, civil('2027-03-26'));
    // One made by hand does not say which month it is.
    expect(marchPaid.salaryMonths).toEqual([]);
    expect(marchPaid.expected.salariesCentavos).toBe(0);
    expect((await costs(april, civil('2027-04-02'))).expected).toMatchObject({
      salariesCentavos: coordinatorCentavos + assistantCentavos,
    });
    await pay({
      staffMemberId: carolina,
      amountCentavos: coordinatorCentavos,
      paidOn: '2027-03-28',
    });
    expect((await costs(april, civil('2027-04-02'))).expected).toMatchObject({
      salariesCentavos: assistantCentavos,
    });
  });

  it('expects a Trainer’s closed month where it is paid, with its classes', async () => {
    const today = civil('2027-04-02');
    const before = await costs(april, today);
    await draft({
      staffMemberId: emma,
      from: '2027-03-01',
      until: '2027-04-01',
      totalCentavos: 65_000,
    });
    const owed = await costs(april, today);
    expect(
      owed.expected.trainersCentavos - before.expected.trainersCentavos,
    ).toBe(65_000);
    expect(owed.unpaidClasses.month).toEqual(march.from);
    expect((await costs(march, today)).expected.trainersCentavos).toBe(0);
  });

  it('keeps what is late in the current month until it is paid', async () => {
    const may = { from: civil('2027-05-01'), until: civil('2027-06-01') };
    const today = civil('2027-05-03');
    expect((await costs(april, today)).expected.trainersCentavos).toBe(0);
    const late = await costs(may, today);
    expect(late.expected.trainersCentavos).toBeGreaterThanOrEqual(65_000);
  });

  it('does not split a week between two months', async () => {
    const today = civil('2027-05-05');
    const may = { from: civil('2027-05-01'), until: civil('2027-06-01') };
    await pay({
      staffMemberId: emma,
      amountCentavos: 70_000,
      paidOn: '2027-05-04',
      statement: { from: '2027-04-26', until: '2027-05-03' },
    });
    expect((await costs(april, today)).registered.salariesCentavos).toBe(0);
    expect((await costs(may, today)).registered.salariesCentavos).toBe(70_000);
  });

  it('expects a salary again when its payment is corrected to another person', async () => {
    const today = civil('2027-07-10');
    const july = { from: civil('2027-07-01'), until: civil('2027-08-01') };
    const paymentId = await pay({
      staffMemberId: camila,
      amountCentavos: assistantCentavos,
      paidOn: '2027-07-02',
      statement: { from: '2027-06-01', until: '2027-07-01' },
    });
    const paid = await costs(july, today);
    expect(paid.expected.salariesCentavos).toBe(coordinatorCentavos);
    await world.prisma.salaryPayment.update({
      where: { id: paymentId },
      data: { staffMemberId: carolina },
    });
    const corrected = await costs(july, today);
    expect(corrected.registered.salariesCentavos).toBe(assistantCentavos);
    expect(corrected.expected.salariesCentavos).toBe(
      assistantCentavos + (coordinatorCentavos - assistantCentavos),
    );
  });

  it('expects nothing of a Coordinator who left', async () => {
    const september = { from: civil('2027-09-01'), until: civil('2027-10-01') };
    const today = civil('2027-09-02');
    const before = await costs(september, today);
    await world.prisma.account.updateMany({
      where: { staffMember: { is: { id: carolina } } },
      data: { disabledAt: new Date('2027-05-10T15:00:00.000Z') },
    });
    expect((await costs(september, today)).expected.salariesCentavos).toBe(
      before.expected.salariesCentavos - coordinatorCentavos,
    );
  });
});

// The same answer whether or not the hourly worker has drafted the months.
describe('the salaries the worker drafts (PostgreSQL)', () => {
  let world: EvaluationTestWorld;
  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    await world.prisma.staffSalary.createMany({
      data: [
        {
          staffMemberId: carolina,
          kind: 'MONTHLY',
          amountCentavos: 400_000,
          effectiveFrom: february.from,
        },
        {
          staffMemberId: camila,
          kind: 'MONTHLY',
          amountCentavos: 900_000,
          effectiveFrom: february.from,
        },
      ],
    });
  });
  afterAll(async () => {
    await world?.stop();
  });

  it('keeps an advance on a salary approved for the rest of it', async () => {
    const { accountId } = await world.principalOf('paola.mendoza@example.com');
    const payment = (amountCentavos: number, paidOn: string) =>
      world.prisma.salaryPayment.create({
        data: {
          staffMemberId: camila,
          amountCentavos,
          paidOn: civil(paidOn),
          recordedByAccountId: accountId,
        },
        select: { id: true },
      });
    // Bs 500 of January's Bs 2.800 by hand in February, and its statement
    // approved for the rest the day after.
    await payment(50_000, '2027-02-02');
    const { id } = await payment(230_000, '2027-02-03');
    await world.prisma.payStatement.create({
      data: {
        staffMemberId: camila,
        month: civil('2027-01-01'),
        periodStart: civil('2027-01-01'),
        periodEnd: february.from,
        state: 'APPROVED',
        totalCentavos: 280_000,
        salaryPaymentId: id,
        approvedByAccountId: accountId,
        approvedAt: now,
      },
    });
    // February's, to pay in March, is whole.
    const { expected } = await readMonthCosts(
      world.prisma,
      march,
      civil('2027-03-10'),
    );
    expect(expected.salariesCentavos).toBe(1_300_000);
  });

  it('gives the same with the worker’s drafts as before them', async () => {
    const today = civil('2027-03-10');
    const read = async (month: { from: Date; until: Date }) =>
      (await readMonthCosts(world.prisma, month, today)).expected
        .salariesCentavos;
    expect([await read(february), await read(march)]).toEqual([0, 1_300_000]);
    const statements = createPrismaPayStatements(world.prisma, {
      now: () => now,
      factsOfMonth: (from, until) =>
        trainerMonthFacts(world.prisma, from, until),
      coordinatorFactsOfMonth: (from, until) =>
        coordinatorMonthFacts(world.prisma, from, until),
      salariedFactsOfMonth: (from, until) =>
        salariedMonthFacts(world.prisma, from, until, now),
    });
    await statements.draftMonth(february.from);
    await statements.draftMonth(march.from);
    const drafts = await world.prisma.payStatement.findMany({
      where: {
        staffMemberId: { in: [carolina, camila] },
        periodStart: february.from,
        deletedAt: null,
      },
      select: { totalCentavos: true },
    });
    expect(drafts).toHaveLength(2);
    expect([await read(february), await read(march)]).toEqual([
      0,
      drafts.reduce((total, row) => total + row.totalCentavos, 0),
    ]);
  });
});
