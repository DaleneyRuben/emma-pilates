import { consultationCostsOfMonth } from '../../booking/evaluations/nutritionist-cost';
import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import type { PayPeriod } from '../payroll/pay-period';
import { salariesInForce } from '../payroll/salaried-pay-facts';
import { monthClasses, trainerDays } from './month-classes';
import { costInMonth, monthCosts, type MonthCosts } from './month-costs';

// What the month's costs are worked out from (month-costs.ts). Back Office
// owns Expenses, salaries and statements; Booking owns the schedule and the
// consultations (ADR-0103).
export const readMonthCosts = async (
  prisma: PrismaClient,
  month: PayPeriod,
  /** The Bolivia civil day it is read on. */
  today: Date,
): Promise<MonthCosts> => {
  const { from, until } = month;
  const [
    expenses,
    salaried,
    schedule,
    payRate,
    consultations,
    payments,
    statements,
  ] = await Promise.all([
    prisma.expense.findMany({
      where: { incurredOn: { gte: from, lt: until }, voidedAt: null },
      select: { amountCentavos: true },
    }),
    // Whoever the worker drafts a statement for: an Assistant deactivated
    // after the month began is still owed it, a Coordinator is not
    // (salaried-pay-facts.ts, coordinator-pay-facts.ts).
    prisma.staffMember.findMany({
      where: {
        deletedAt: null,
        OR: [
          { role: 'COORDINATOR', account: { disabledAt: null } },
          {
            role: 'ASSISTANT',
            account: {
              OR: [
                { disabledAt: null },
                { disabledAt: { gte: boliviaInstant(from, 0) } },
              ],
            },
          },
        ],
      },
      select: { id: true },
    }),
    prisma.sessionSchedule.findMany({
      select: {
        trainerStaffMemberId: true,
        effectiveFrom: true,
        effectiveUntil: true,
        pausedFrom: true,
        pausedUntil: true,
      },
    }),
    prisma.payRateRule.findFirst({
      where: { effectiveFrom: { lt: until } },
      orderBy: { effectiveFrom: 'desc' },
      select: { classCentavos: true },
    }),
    consultationCostsOfMonth(prisma, from),
    prisma.salaryPayment.findMany({
      where: {
        OR: [
          {
            payStatement: {
              is: {
                periodStart: { lt: until },
                periodEnd: { gt: from },
                deletedAt: null,
              },
            },
          },
          { paidOn: { gte: from, lt: until } },
        ],
      },
      select: {
        staffMemberId: true,
        amountCentavos: true,
        paidOn: true,
        staffMember: { select: { role: true } },
        payStatement: {
          select: {
            staffMemberId: true,
            periodStart: true,
            periodEnd: true,
            deletedAt: true,
          },
        },
      },
    }),
    prisma.payStatement.findMany({
      where: {
        deletedAt: null,
        periodStart: { lt: until },
        periodEnd: { gt: from },
      },
      select: {
        staffMemberId: true,
        periodStart: true,
        periodEnd: true,
        evaluationId: true,
        state: true,
        totalCentavos: true,
        staffMember: { select: { role: true } },
        salaryPayment: { select: { staffMemberId: true } },
      },
    }),
  ]);
  const [salaries, perEvaluation] = await Promise.all([
    salariesInForce(prisma, {
      staffMemberIds: salaried.map(({ id }) => id),
      kind: 'MONTHLY',
      month: from,
    }),
    salariesInForce(prisma, {
      staffMemberIds: [
        ...new Set(consultations.map((held) => held.staffMemberId)),
      ],
      kind: 'PER_EVALUATION',
      month: from,
    }),
  ]);
  const inMonth = (row: (typeof statements)[number], amountCentavos: number) =>
    costInMonth(
      {
        amountCentavos,
        paidOn: row.periodStart,
        covers: { from: row.periodStart, until: row.periodEnd },
      },
      month,
    );
  // Its payment corrected to another person, a statement pays nobody.
  const isPaid = (row: (typeof statements)[number]) =>
    row.state === 'APPROVED' &&
    (row.salaryPayment === null ||
      row.salaryPayment.staffMemberId === row.staffMemberId);
  return monthCosts({
    month,
    expenses: expenses.map(({ amountCentavos }) => ({
      amountCentavos,
      recurringExpenseId: null,
    })),
    // «Se repite cada mes» waits for its table (the SQL is with the owner).
    repeated: [],
    monthlySalaries: [...salaries].map(([staffMemberId, amountCentavos]) => ({
      staffMemberId,
      amountCentavos,
    })),
    trainers: {
      classes: monthClasses(schedule, month),
      classCentavos: payRate?.classCentavos ?? 0,
      days: trainerDays(schedule, month),
      payees: payments
        .filter((payment) => payment.staffMember.role === 'TRAINER')
        .map((payment) => payment.staffMemberId),
      drafts:
        until > today
          ? null
          : statements
              .filter(
                (row) => !isPaid(row) && row.staffMember.role === 'TRAINER',
              )
              .map((row) => ({
                staffMemberId: row.staffMemberId,
                amountCentavos: inMonth(row, row.totalCentavos),
              })),
    },
    // Her own pay per Evaluation is what her statement will ask for.
    consultations: consultations.map((held) => ({
      ...held,
      costCentavos: perEvaluation.get(held.staffMemberId) ?? held.costCentavos,
    })),
    payments: payments
      .map((payment) => {
        const statement =
          payment.payStatement?.deletedAt === null
            ? payment.payStatement
            : null;
        return {
          staffMemberId: payment.staffMemberId,
          amountCentavos: costInMonth(
            {
              amountCentavos: payment.amountCentavos,
              paidOn: payment.paidOn,
              covers:
                statement === null
                  ? null
                  : { from: statement.periodStart, until: statement.periodEnd },
            },
            month,
          ),
          // Corrected to another person, it no longer pays that statement.
          fromStatement: statement?.staffMemberId === payment.staffMemberId,
        };
      })
      .filter((payment) => payment.amountCentavos > 0),
    paidPeriods: statements.filter(isPaid).map((row) => ({
      staffMemberId: row.staffMemberId,
      from: row.periodStart,
      until: row.periodEnd,
      evaluationId: row.evaluationId,
    })),
  });
};
