import type { PrismaClient } from '../../generated/prisma/client';
import { nutritionistEvaluationsBefore } from '../../booking/evaluations/nutritionist-month-evaluations';
import { boliviaDate, boliviaInstant } from '../../time/bolivia-time';
import { monthOf } from './pay-period';

type HeldEvaluation = {
  evaluationId: string;
  staffMemberId: string;
  staffMemberName: string;
  day: Date;
  month: Date;
  /** Whether an amount of hers covers its month. */
  hasAmount: boolean;
  /** Whether she has an amount at all, for this month or another. */
  hasAnyAmount: boolean;
};

type Asked = {
  now: Date;
  /** Only those of the months before this one. */
  before?: Date;
  staffMemberId?: string;
};

/** Every Evaluation each Nutritionist held that her pay counts. */
export const heldEvaluations = async (
  prisma: PrismaClient,
  input: Asked,
): Promise<HeldEvaluation[]> => {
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
      const held = await nutritionistEvaluationsBefore(prisma, {
        nutritionistStaffMemberId: member.id,
        now: input.now,
        before: input.before,
      });
      const first = member.salaries.at(0)?.effectiveFrom;
      const disabledAt = member.account?.disabledAt ?? null;
      return held
        .map(({ id, startsAt }) => {
          const day = boliviaDate(startsAt);
          const month = monthOf(day);
          return {
            evaluationId: id,
            staffMemberId: member.id,
            staffMemberName: member.name,
            day,
            month,
            hasAmount: first !== undefined && first <= month,
            hasAnyAmount: first !== undefined,
          };
        })
        .filter(
          // As her pay counts them: none of a month after she was deactivated.
          ({ month }) =>
            disabledAt === null || disabledAt >= boliviaInstant(month, 0),
        );
    }),
  );
  return perPerson.flat();
};

/**
 * V12-5 (owner, 2026-12-30): the Evaluations each Nutritionist held in a
 * month no amount covers, so nothing is owed for them yet: every month before
 * her first amount, or all of them while she has none.
 */
export const evaluationsWithoutAmount = async (
  prisma: PrismaClient,
  input: Asked,
): Promise<HeldEvaluation[]> =>
  (await heldEvaluations(prisma, input)).filter(({ hasAmount }) => !hasAmount);
