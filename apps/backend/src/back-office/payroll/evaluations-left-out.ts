import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { heldEvaluations } from './evaluations-without-amount';
import { redraftNutritionistPayOfEvaluation } from './nutritionist-statement-redraft';
import { monthOf } from './pay-period';

/**
 * V12-5: an amount may start months back, and its Evaluations are drafted
 * right after it is saved. The hourly worker comes back for any left without
 * a statement: its own months are only the current one and the one before.
 */
export const draftEvaluationsLeftOut = async (
  prisma: PrismaClient,
  now: Date,
): Promise<void> => {
  const today = boliviaDate(now);
  const previous = new Date(
    Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 1, 1),
  );
  const covered = (
    await heldEvaluations(prisma, { now, before: monthOf(previous) })
  ).filter(({ hasAmount }) => hasAmount);
  if (covered.length === 0) return;
  const statements = await prisma.payStatement.findMany({
    where: {
      deletedAt: null,
      staffMemberId: {
        in: [...new Set(covered.map(({ staffMemberId }) => staffMemberId))],
      },
      periodStart: { lt: previous },
      OR: [{ evaluationId: { not: null } }, { state: 'APPROVED' }],
    },
    select: {
      staffMemberId: true,
      evaluationId: true,
      periodStart: true,
      periodEnd: true,
    },
  });
  for (const { evaluationId, staffMemberId, day } of covered) {
    const settled = statements.some(
      (row) =>
        row.evaluationId === evaluationId ||
        // Her month was already paid as a month.
        (row.evaluationId === null &&
          row.staffMemberId === staffMemberId &&
          row.periodStart <= day &&
          row.periodEnd > day),
    );
    if (settled) continue;
    await redraftNutritionistPayOfEvaluation(prisma, evaluationId, now);
  }
};
