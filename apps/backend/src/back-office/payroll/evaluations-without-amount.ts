import type { PrismaClient } from '../../generated/prisma/client';
import { nutritionistEvaluationsBefore } from '../../booking/evaluations/nutritionist-month-evaluations';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import { monthOf } from './pay-period';

export type EvaluationWithoutAmount = {
  evaluationId: string;
  staffMemberId: string;
  staffMemberName: string;
  month: Date;
};

/**
 * V12-5 (owner, 2026-12-30): the Evaluations each Nutritionist held in a
 * month no amount covers, so nothing is owed for them yet: every month before
 * her first amount, or all of them while she has none.
 */
export const evaluationsWithoutAmount = async (
  prisma: PrismaClient,
  input: {
    now: Date;
    /** Only those of the months before this one. */
    before?: Date;
    staffMemberId?: string;
  },
): Promise<EvaluationWithoutAmount[]> => {
  const nutritionists = await prisma.staffMember.findMany({
    where: {
      role: 'NUTRITIONIST',
      deletedAt: null,
      ...(input.staffMemberId === undefined ? {} : { id: input.staffMemberId }),
    },
    orderBy: [{ name: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      name: true,
      account: { select: { disabledAt: true } },
      salaries: {
        where: { kind: 'PER_EVALUATION', deletedAt: null },
        orderBy: { effectiveFrom: 'asc' },
        take: 1,
        select: { effectiveFrom: true },
      },
    },
  });
  const perPerson = await Promise.all(
    nutritionists.map(async (member) => {
      const limits = [input.before, member.salaries[0]?.effectiveFrom].filter(
        (limit) => limit !== undefined,
      );
      const held = await nutritionistEvaluationsBefore(prisma, {
        nutritionistStaffMemberId: member.id,
        now: input.now,
        months: limits,
      });
      const disabledAt = member.account?.disabledAt ?? null;
      return held
        .map((evaluation) => ({
          evaluationId: evaluation.id,
          staffMemberId: member.id,
          staffMemberName: member.name,
          month: monthOf(boliviaDate(evaluation.startsAt)),
        }))
        .filter(
          // As her pay counts them: none of a month after she was deactivated.
          ({ month }) =>
            disabledAt === null || disabledAt >= boliviaInstant(month, 0),
        );
    }),
  );
  return perPerson.flat();
};
