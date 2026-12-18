import type { PrismaClient } from '../../generated/prisma/client';
import { nutritionistEvaluationsOfMonth } from '../../booking/evaluations/nutritionist-month-evaluations';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import type { PaidEvaluation } from './salaried-pay';
import { salaryInForce } from './staff-salaries';

export type SalariedMonthFacts = {
  assistants: { staffMemberId: string; monthlyCentavos: number }[];
  nutritionists: {
    staffMemberId: string;
    perEvaluationCentavos: number;
    evaluations: PaidEvaluation[];
  }[];
};

/** Each person's amount in force for the month; absent when none is set. */
export const salariesInForce = async (
  prisma: PrismaClient,
  input: {
    staffMemberIds: string[];
    kind: 'MONTHLY' | 'PER_EVALUATION';
    month: Date;
  },
): Promise<Map<string, number>> => {
  const rows = await prisma.staffSalary.findMany({
    where: {
      staffMemberId: { in: input.staffMemberIds },
      kind: input.kind,
      deletedAt: null,
      effectiveFrom: { lte: input.month },
    },
    select: { staffMemberId: true, amountCentavos: true, effectiveFrom: true },
  });
  const amounts = new Map<string, number>();
  for (const staffMemberId of input.staffMemberIds) {
    const amount = salaryInForce(
      rows.filter((row) => row.staffMemberId === staffMemberId),
      input.month,
    );
    if (amount !== null) amounts.set(staffMemberId, amount);
  }
  return amounts;
};

// Owner, 2026-11-28 (staff payments): every active Assistant and Nutritionist
// with an amount set for the month. Booking owns the Evaluations.
export const salariedMonthFacts = async (
  prisma: PrismaClient,
  from: Date,
  _until: Date,
  now: Date,
): Promise<SalariedMonthFacts> => {
  const staff = await prisma.staffMember.findMany({
    where: {
      role: { in: ['ASSISTANT', 'NUTRITIONIST'] },
      deletedAt: null,
      // Deactivated after the month began, she is still owed what she
      // worked in it (review, 2026-11-28).
      account: {
        OR: [
          { disabledAt: null },
          { disabledAt: { gte: boliviaInstant(from, 0) } },
        ],
      },
    },
    orderBy: { createdAt: 'asc' },
    select: { id: true, role: true },
  });
  const idsOf = (role: string) =>
    staff.filter((member) => member.role === role).map((member) => member.id);
  const [monthly, perEvaluation, evaluations] = await Promise.all([
    salariesInForce(prisma, {
      staffMemberIds: idsOf('ASSISTANT'),
      kind: 'MONTHLY',
      month: from,
    }),
    salariesInForce(prisma, {
      staffMemberIds: idsOf('NUTRITIONIST'),
      kind: 'PER_EVALUATION',
      month: from,
    }),
    nutritionistEvaluationsOfMonth(prisma, { month: from, now }),
  ]);
  return {
    assistants: [...monthly].map(([staffMemberId, monthlyCentavos]) => ({
      staffMemberId,
      monthlyCentavos,
    })),
    nutritionists: [...perEvaluation].map(
      ([staffMemberId, perEvaluationCentavos]) => ({
        staffMemberId,
        perEvaluationCentavos,
        evaluations: evaluations
          .filter((held) => held.nutritionistStaffMemberId === staffMemberId)
          .map((held) => ({
            evaluationId: held.id,
            day: boliviaDate(held.startsAt),
            clientName: held.clientName,
            attendance: held.attendance,
          })),
      }),
    ),
  };
};
