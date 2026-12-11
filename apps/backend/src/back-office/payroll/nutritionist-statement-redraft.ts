import { Logger } from '@nestjs/common';
import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { BackOfficeError } from '../back-office-errors';
import { replaceDraft, withdrawStaleDrafts } from './pay-statement-drafts';
import { nutritionistPay } from './salaried-pay';
import { salariedMonthFacts } from './salaried-pay-facts';

const logger = new Logger('NutritionistPayRedraft');

// Review finding 5 (PR #447): Booking calls this right after it commits an
// Evaluation's «Asistió», «Faltó» or a cleared mark. Her open (draft)
// statement covering that day is redrafted the way the worker drafts it; an
// approved one is never touched and none is created here. The mark is
// already saved, so a failed redraft never fails it: the hourly worker
// redrafts the month anyway.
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
    const staffMemberId = evaluation.slot.nutritionistStaffMemberId;
    const day = boliviaDate(evaluation.slot.startsAt);
    const open = await prisma.payStatement.findFirst({
      where: {
        staffMemberId,
        state: 'DRAFT',
        deletedAt: null,
        periodStart: { lte: day },
        periodEnd: { gt: day },
        staffMember: { role: 'NUTRITIONIST' },
      },
      select: { periodStart: true, periodEnd: true },
    });
    if (open === null) return;
    const period = { from: open.periodStart, until: open.periodEnd };
    const facts = await salariedMonthFacts(
      prisma,
      period.from,
      period.until,
      now,
    );
    const mine = facts.nutritionists.find(
      (row) => row.staffMemberId === staffMemberId,
    );
    const pay =
      mine === undefined
        ? { lines: [], totalCentavos: 0 }
        : nutritionistPay(mine.perEvaluationCentavos, mine.evaluations);
    if (pay.lines.length === 0) {
      await withdrawStaleDrafts(prisma, {
        period,
        current: new Set(),
        roles: ['NUTRITIONIST'],
        now,
        only: staffMemberId,
      });
      return;
    }
    await prisma.$transaction((transaction) =>
      replaceDraft(transaction, {
        staffMemberId,
        period,
        mode: 'worker',
        lines: pay.lines,
        totalCentavos: pay.totalCentavos,
        now,
      }),
    );
  } catch (error: unknown) {
    if (
      error instanceof BackOfficeError &&
      error.code === 'pay_statement_period_overlaps'
    ) {
      return;
    }
    logger.warn(
      `evaluation pay redraft failed: ${error instanceof Error ? error.message : String(error)}`,
    );
  }
};
