import { randomUUID } from 'node:crypto';
import { createPrismaExpenses } from '../../src/back-office/expenses/prisma-expenses';
import { createPrismaVoidExpense } from '../../src/back-office/expenses/prisma-void-expense';
import { readMonthCosts } from '../../src/back-office/finance/month-cost-facts';
import { deterministicId } from '../../src/development-fixtures/deterministic-id';
import {
  branchIdOf,
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const civil = (text: string) => new Date(`${text}T00:00:00.000Z`);
const february = { from: civil('2027-02-01'), until: civil('2027-03-01') };
const march = { from: civil('2027-03-01'), until: civil('2027-04-01') };
const now = new Date('2027-03-10T15:00:00.000Z');

const camila = deterministicId('staff-member:camila');
const carolina = deterministicId('staff-member:carolina');
const emma = deterministicId('staff-member:emma');
// The fixtures already pay the Coordinator a base of Bs 3.500 and the
// Assistant (Camila) Bs 2.800.
const coordinatorCentavos = 350_000;
const assistantCentavos = 280_000;

// The month's costs read from PostgreSQL: what is registered, and what is
// expected until it is paid (owner, 2026-12-23).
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

  it('starts with the configured salaries expected and nothing registered', async () => {
    const result = await costs(february);
    expect(result.known).toBe(true);
    expect(result.expected.salariesCentavos).toBe(
      coordinatorCentavos + assistantCentavos,
    );
    expect(result.registered).toEqual({
      expensesCentavos: 0,
      salariesCentavos: 0,
    });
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

  it('expects a configured salary, then counts its payment in the month it covers', async () => {
    await world.prisma.staffSalary.create({
      data: {
        staffMemberId: camila,
        kind: 'MONTHLY',
        amountCentavos: 340_000,
        effectiveFrom: february.from,
      },
    });
    const before = await costs(february);
    expect(before.expected.salariesCentavos).toBe(
      coordinatorCentavos + 340_000,
    );
    expect(before.known).toBe(true);

    await pay({
      staffMemberId: camila,
      amountCentavos: 330_000,
      paidOn: '2027-03-02',
      statement: { from: '2027-02-01', until: '2027-03-01' },
    });
    const paid = await costs(february);
    expect(paid.registered.salariesCentavos).toBe(330_000);
    expect(paid.expected.salariesCentavos).toBe(coordinatorCentavos);
    // March still expects its own, and February's pay is not in it.
    const next = await costs(march);
    expect(next.registered.salariesCentavos).toBe(0);
    expect(next.expected.salariesCentavos).toBe(coordinatorCentavos + 340_000);
  });

  it('takes a part paid without a statement off what is expected', async () => {
    await pay({
      staffMemberId: camila,
      amountCentavos: 100_000,
      paidOn: '2027-03-05',
    });
    const result = await costs(march);
    expect(result.registered.salariesCentavos).toBe(100_000);
    expect(result.expected.salariesCentavos).toBe(
      coordinatorCentavos + 240_000,
    );
  });

  it('expects the published week’s Trainers until their pay, and the plan’s 33 with none', async () => {
    const schedule = await world.prisma.sessionSchedule.findMany({
      where: {
        effectiveFrom: { lt: february.until },
        OR: [
          { effectiveUntil: null },
          { effectiveUntil: { gte: february.until } },
        ],
      },
      select: { trainerStaffMemberId: true },
    });
    const hers = schedule.filter(
      (weekly) => weekly.trainerStaffMemberId === emma,
    ).length;
    expect(hers).toBeGreaterThan(0);
    const planned = Math.round(schedule.length * 4.33) * 6_500;
    expect((await costs(february)).expected.trainersCentavos).toBe(planned);

    await pay({
      staffMemberId: emma,
      amountCentavos: 120_000,
      paidOn: '2027-03-01',
      statement: { from: '2027-02-01', until: '2027-03-01' },
    });
    const paid = await costs(february);
    expect(paid.registered.salariesCentavos).toBe(330_000 + 120_000);
    expect(paid.expected.trainersCentavos).toBe(
      Math.round((planned * (schedule.length - hers)) / schedule.length),
    );

    await world.prisma.$executeRaw`UPDATE booking.session_schedules
      SET paused_from = effective_from, paused_until = NULL`;
    expect((await costs(march)).expected.trainersCentavos).toBe(929_500);
  });

  // April to June, away from the months above.
  const april = { from: civil('2027-04-01'), until: civil('2027-05-01') };
  const may = { from: civil('2027-05-01'), until: civil('2027-06-01') };

  it('splits a week’s pay between the two months it covers', async () => {
    await pay({
      staffMemberId: emma,
      amountCentavos: 70_000,
      paidOn: '2027-05-04',
      statement: { from: '2027-04-26', until: '2027-05-03' },
    });
    expect((await costs(april)).registered.salariesCentavos).toBe(50_000);
    expect((await costs(may)).registered.salariesCentavos).toBe(20_000);
  });

  it('expects only the drafted pay once the month is over', async () => {
    expect((await costs(april)).expected.trainersCentavos).toBe(
      929_500 - 50_000,
    );
    const over = () => costs(april, civil('2027-05-01'));
    expect((await over()).expected.trainersCentavos).toBe(0);
    await world.prisma.payStatement.create({
      data: {
        staffMemberId: emma,
        month: april.from,
        periodStart: civil('2027-04-19'),
        periodEnd: civil('2027-04-26'),
        state: 'DRAFT',
        totalCentavos: 65_000,
      },
    });
    expect((await over()).expected.trainersCentavos).toBe(65_000);
  });

  it('expects a salary again when its payment is corrected to another person', async () => {
    const paymentId = await pay({
      staffMemberId: camila,
      amountCentavos: 340_000,
      paidOn: '2027-05-02',
      statement: { from: '2027-04-01', until: '2027-05-01' },
    });
    expect((await costs(april)).expected.salariesCentavos).toBe(
      coordinatorCentavos,
    );
    await world.prisma.salaryPayment.update({
      where: { id: paymentId },
      data: { staffMemberId: carolina },
    });
    const corrected = await costs(april);
    expect(corrected.registered.salariesCentavos).toBe(50_000 + 340_000);
    expect(corrected.expected.salariesCentavos).toBe(
      340_000 + (coordinatorCentavos - 340_000),
    );
  });

  it('expects a Trainer’s closed month again when her payment is corrected to another', async () => {
    const june = { from: civil('2027-06-01'), until: civil('2027-07-01') };
    const paymentId = await pay({
      staffMemberId: emma,
      amountCentavos: 450_000,
      paidOn: '2027-07-02',
      statement: { from: '2027-06-01', until: '2027-07-01' },
    });
    const over = () => costs(june, civil('2027-07-05'));
    expect((await over()).expected.trainersCentavos).toBe(0);
    await world.prisma.salaryPayment.update({
      where: { id: paymentId },
      data: { staffMemberId: camila },
    });
    expect((await over()).expected.trainersCentavos).toBe(450_000);
  });

  it('expects nothing of a Coordinator who left', async () => {
    const before = await costs(may);
    await world.prisma.account.updateMany({
      where: { staffMember: { is: { id: carolina } } },
      data: { disabledAt: new Date('2027-05-10T15:00:00.000Z') },
    });
    expect((await costs(may)).expected.salariesCentavos).toBe(
      before.expected.salariesCentavos - coordinatorCentavos,
    );
  });
});
