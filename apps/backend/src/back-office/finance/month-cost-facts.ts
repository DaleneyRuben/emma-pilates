import { consultationCostsOfMonth } from '../../booking/evaluations/nutritionist-cost';
import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import {
  expensesOfMonth,
  readRepeatedExpenses,
} from '../expenses/prisma-repeated-expenses';
import { pendingRepeated } from '../expenses/repeated-expenses';
import { monthOf, type PayPeriod } from '../payroll/pay-period';
import { taughtLines } from '../payroll/pay-statement-rows';
import { readRoleStartDays } from '../payroll/role-changes';
import { salariesInForce } from '../payroll/salaried-pay-facts';
import { withMonthlyFromCreation } from '../payroll/trainer-pay-periods';
import { costLines } from './cost-lines';
import {
  distinctMonths,
  monthCosts,
  payStartsNextMonth,
  type StaffDue,
} from './month-costs';
import {
  dueKindOf,
  openTrainerDues,
  statementDue,
  unstatedSalaryDues,
} from './staff-dues';

const monthBefore = ({ from }: PayPeriod): PayPeriod => ({
  from: new Date(Date.UTC(from.getUTCFullYear(), from.getUTCMonth() - 1, 1)),
  until: from,
});

const daysBefore = (day: Date, days: number) =>
  new Date(day.getTime() - days * 86_400_000);

/** The live statements of any month, paid or not. */
const readStatements = async (prisma: PrismaClient) => {
  const rows = await prisma.payStatement.findMany({
    where: { deletedAt: null },
    select: {
      id: true,
      staffMemberId: true,
      periodStart: true,
      periodEnd: true,
      evaluationId: true,
      state: true,
      totalCentavos: true,
      staffMember: { select: { role: true } },
      salaryPayment: {
        select: { staffMemberId: true, amountCentavos: true, paidOn: true },
      },
    },
  });
  const taught = new Set(
    (
      await prisma.payStatementLine.findMany({
        where: taughtLines,
        distinct: ['payStatementId'],
        select: { payStatementId: true },
      })
    ).map((line) => line.payStatementId),
  );
  const statements = rows.map(({ staffMember, state, ...row }) => ({
    ...row,
    // Her classes stay a Trainer's after she changes Role (audit V03-02).
    role: taught.has(row.id) ? 'TRAINER' : staffMember.role,
    // Its payment corrected to another person, a statement pays nobody.
    paid:
      state === 'APPROVED' &&
      (row.salaryPayment === null ||
        row.salaryPayment.staffMemberId === row.staffMemberId),
  }));
  // Only what a Trainer is still owed says its classes.
  const lines = await prisma.payStatementLine.findMany({
    where: {
      deletedAt: null,
      payStatementId: {
        in: statements
          .filter((row) => !row.paid && row.role === 'TRAINER')
          .map((row) => row.id),
      },
    },
    select: { payStatementId: true, kind: true, amountCentavos: true },
  });
  return statements.map((row) => ({
    ...row,
    lines: lines.filter((line) => line.payStatementId === row.id),
  }));
};

type Statement = Awaited<ReturnType<typeof readStatements>>[number];

/** What each Trainer's periods in progress will ask for. */
const readOpenTrainerDues = async (
  prisma: PrismaClient,
  input: {
    month: PayPeriod;
    today: Date;
    statements: Statement[];
    classCentavos: number;
  },
): Promise<StaffDue[]> => {
  const { month, today } = input;
  const [trainers, rows, sessions] = await Promise.all([
    prisma.staffMember.findMany({
      where: { role: 'TRAINER', deletedAt: null },
      select: { id: true, createdAt: true },
    }),
    prisma.staffPayPeriod.findMany({
      where: { deletedAt: null },
      select: {
        staffMemberId: true,
        period: true,
        effectiveFrom: true,
        createdAt: true,
      },
    }),
    // The real classes, 30 days ahead (ADR-0059): with their substitutes,
    // and without the ones cancelled or paused. A week may begin or end
    // outside the month.
    prisma.session.findMany({
      where: {
        state: { not: 'CANCELLED' },
        startsAt: {
          gte: boliviaInstant(daysBefore(month.from, 7), 0),
          lt: boliviaInstant(daysBefore(month.until, -7), 0),
        },
      },
      select: { trainerStaffMemberId: true, startsAt: true },
    }),
  ]);
  return trainers.flatMap(({ id, createdAt }) =>
    openTrainerDues({
      staffMemberId: id,
      rows: withMonthlyFromCreation(
        rows.filter((row) => row.staffMemberId === id),
        createdAt,
      ),
      month,
      today,
      statements: input.statements.filter((row) => row.staffMemberId === id),
      sessionDays: sessions
        .filter((session) => session.trainerStaffMemberId === id)
        .map((session) => boliviaDate(session.startsAt)),
      classCentavos: input.classCentavos,
    }),
  );
};

/** The configured salaries of `month` that no statement asks for yet. */
const readUnstatedSalaries = async (
  prisma: PrismaClient,
  month: PayPeriod,
  statements: Statement[],
): Promise<StaffDue[]> => {
  // Whoever the worker drafts a statement for: an Assistant deactivated
  // after the month began is still owed it, a Coordinator is not
  // (salaried-pay-facts.ts, coordinator-pay-facts.ts).
  const staff = await prisma.staffMember.findMany({
    where: {
      deletedAt: null,
      OR: [
        { role: 'COORDINATOR', account: { disabledAt: null } },
        {
          role: 'ASSISTANT',
          account: {
            OR: [
              { disabledAt: null },
              { disabledAt: { gte: boliviaInstant(month.from, 0) } },
            ],
          },
        },
      ],
    },
    select: { id: true, role: true, createdAt: true },
  });
  // A month before she coordinated owes her nothing (audit V03-03).
  const changedOn = await readRoleStartDays(prisma, 'coordinator');
  const amounts = await salariesInForce(prisma, {
    staffMemberIds: staff.map(({ id }) => id),
    kind: 'MONTHLY',
    month: month.from,
  });
  return unstatedSalaryDues(
    staff.flatMap(({ id, role, createdAt }) => {
      const amountCentavos = amounts.get(id);
      const since = changedOn.get(id) ?? boliviaDate(createdAt);
      return amountCentavos === undefined ||
        (role === 'COORDINATOR' && since >= month.until)
        ? []
        : [{ staffMemberId: id, role, amountCentavos }];
    }),
    month,
    statements,
  );
};

/** The month's consultations without a statement: to come, or not drafted. */
const readUnstatedConsultations = async (
  prisma: PrismaClient,
  month: PayPeriod,
  statements: Statement[],
): Promise<StaffDue[]> => {
  const consultations = (
    await consultationCostsOfMonth(prisma, month.from)
  ).filter(
    (held) =>
      !statements.some(
        (row) =>
          row.staffMemberId === held.staffMemberId &&
          (row.evaluationId === null
            ? row.periodStart <= held.day && held.day < row.periodEnd
            : row.evaluationId === held.evaluationId),
      ),
  );
  // Her own pay per Evaluation is what her statement will ask for.
  const perEvaluation = await salariesInForce(prisma, {
    staffMemberIds: [
      ...new Set(consultations.map((held) => held.staffMemberId)),
    ],
    kind: 'PER_EVALUATION',
    month: month.from,
  });
  return consultations.map((held) => ({
    staffMemberId: held.staffMemberId,
    kind: 'nutritionist' as const,
    begins: held.day,
    ends: new Date(held.day.getTime() + 86_400_000),
    dueOn: held.day,
    amountCentavos: perEvaluation.get(held.staffMemberId) ?? held.costCentavos,
    classes: 0,
    estimated: false,
  }));
};

// What the month's costs are worked out from (month-costs.ts). Back Office
// owns Expenses, salaries and statements; Booking owns the classes and the
// consultations (ADR-0103).
export const readMonthCosts = async (
  prisma: PrismaClient,
  month: PayPeriod,
  /** The Bolivia civil day it is read on. */
  today: Date,
) => {
  const { from, until } = month;
  const before = monthBefore(month);
  // A month that is over owes the staff nothing: what is late is the current
  // month's.
  const isOver = from < monthOf(today);
  const [expenses, repeatedExpenses, payRate, payments, statements] =
    await Promise.all([
      prisma.expense.findMany({
        where: { voidedAt: null, ...expensesOfMonth(from) },
        select: {
          amountCentavos: true,
          expenseCategory: { select: { name: true } },
        },
      }),
      // An archived Branch no longer pays anything.
      readRepeatedExpenses(prisma, {
        expenses: { some: { branch: { archivedAt: null } } },
      }),
      prisma.payRateRule.findFirst({
        where: { effectiveFrom: { lt: until } },
        orderBy: { effectiveFrom: 'desc' },
        select: { classCentavos: true },
      }),
      prisma.salaryPayment.findMany({
        where: isOver ? { paidOn: { gte: from, lt: until } } : {},
        select: {
          staffMemberId: true,
          amountCentavos: true,
          paidOn: true,
          staffMember: { select: { role: true } },
          payStatement: {
            select: { staffMemberId: true, periodStart: true, deletedAt: true },
          },
        },
      }),
      isOver ? Promise.resolve<Statement[]>([]) : readStatements(prisma),
    ]);
  const classCentavos = payRate?.classCentavos ?? 0;
  const dues = isOver
    ? []
    : (
        await Promise.all([
          readOpenTrainerDues(prisma, {
            // With the month before: its last period is paid in this one.
            month: { from: before.from, until },
            today,
            statements,
            classCentavos,
          }),
          readUnstatedSalaries(prisma, before, statements),
          readUnstatedSalaries(prisma, month, statements),
          readUnstatedConsultations(prisma, before, statements),
          readUnstatedConsultations(prisma, month, statements),
        ])
      )
        .flat()
        .concat(
          statements
            // A Trainer's draft in progress is in her open periods.
            .filter(
              (row) =>
                !row.paid && (row.role !== 'TRAINER' || row.periodEnd <= today),
            )
            .map((row) => statementDue(row, classCentavos)),
        )
        .concat(
          // Paid for less than its total: an advance made it up, if any.
          statements.flatMap((row) => {
            const missing =
              row.totalCentavos -
              (row.salaryPayment?.amountCentavos ?? row.totalCentavos);
            return row.paid && row.salaryPayment !== null && missing > 0
              ? [
                  {
                    ...statementDue(row, classCentavos),
                    amountCentavos: missing,
                    settledOn: row.salaryPayment.paidOn,
                  },
                ]
              : [];
          }),
        );

  const pending = repeatedExpenses.flatMap(
    (expense) => pendingRepeated(expense, from) ?? [],
  );
  const paid = payments.map((payment) => {
    const statement =
      payment.payStatement?.deletedAt === null &&
      // Corrected to another person, it no longer pays that statement.
      payment.payStatement.staffMemberId === payment.staffMemberId
        ? payment.payStatement
        : null;
    return {
      staffMemberId: payment.staffMemberId,
      kind: dueKindOf(payment.staffMember.role),
      role: payment.staffMember.role,
      amountCentavos: payment.amountCentavos,
      paidOn: payment.paidOn,
      loose: statement === null,
      begins: statement?.periodStart ?? null,
    };
  });
  const paidThisMonth = paid.filter(
    (payment) => from <= payment.paidOn && payment.paidOn < until,
  );
  const costs = monthCosts({
    month,
    today,
    expenses,
    repeated: pending.map(({ expectedCentavos }) => ({
      amountCentavos: expectedCentavos,
    })),
    dues,
    payments: paid,
  });
  // The month of the salaries, paid or to pay; none when one of them, made by
  // hand, does not say.
  const salaryBegins = paidThisMonth
    .filter((payment) => payment.kind === 'salaries')
    .map((payment) => payment.begins);
  const salaryMonths = salaryBegins.includes(null)
    ? []
    : distinctMonths([
        ...costs.unpaidSalaryMonths,
        ...salaryBegins.flatMap((begins) => begins ?? []),
      ]);
  return {
    ...costs,
    salaryMonths,
    payStartsNextMonth: payStartsNextMonth({
      month,
      today,
      dues,
      paidBegins: paidThisMonth
        .filter((payment) => payment.kind !== 'nutritionist')
        .map((payment) => payment.begins),
    }),
    lines: costLines({
      expenses: expenses.map((expense) => ({
        categoryName: expense.expenseCategory.name,
        amountCentavos: expense.amountCentavos,
      })),
      pending: pending.map((expense) => ({
        categoryName: expense.expenseCategoryName,
        amountCentavos: expense.expectedCentavos,
      })),
      payments: paidThisMonth,
      expected: costs.expected,
    }),
  };
};

export type MonthCosts = Awaited<ReturnType<typeof readMonthCosts>>;
