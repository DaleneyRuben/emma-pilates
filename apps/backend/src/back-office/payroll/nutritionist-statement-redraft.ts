import { Logger } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { draftEvaluationStatements } from './evaluation-statements';
import { monthOf, monthPeriod } from './pay-period';
import { salariedMonthFacts } from './salaried-pay-facts';

const logger = new Logger('NutritionistPayRedraft');

// Review finding 5 (PR #447): Booking calls this right after it commits an
// Evaluation's «Asistió», «Faltó» or a cleared mark. AFT-027: the mark no
// longer changes what she is paid, only how the line reads, so that
// Evaluation's own draft is rewritten (an approved one is never touched).
// The mark is already saved, so a failed redraft never fails it: the hourly
// worker redrafts the month anyway.
export const redraftNutritionistPayOfEvaluation = async (
  prisma: PrismaClient,
  evaluationId: string,
  now: Date,
): Promise<void> => {
  try {
    const evaluation = await prisma.evaluation.findUnique({
      where: { id: evaluationId },
      select: {
        slot: { select: { startsAt: true, nutritionistStaffMemberId: true } },
      },
    });
    if (evaluation === null) return;
    const month = monthOf(boliviaDate(evaluation.slot.startsAt));
    const window = monthPeriod(month);
    const facts = await salariedMonthFacts(
      prisma,
      window.from,
      window.until,
      now,
    );
    await draftEvaluationStatements(prisma, {
      window,
      nutritionists: facts.nutritionists.filter(
        (row) =>
          row.staffMemberId === evaluation.slot.nutritionistStaffMemberId,
      ),
      now,
      only: evaluationId,
    });
  } catch (error: unknown) {
    logger.warn(
      `evaluation pay redraft failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
