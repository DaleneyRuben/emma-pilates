import { randomUUID } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { civilListDate } from './pay-line-detail';
import { monthOf, type PayPeriod } from './pay-period';
import { databaseCause } from '../back-office-errors';
import { rethrowPeriodOverlap, withdrawDraft } from './pay-statement-drafts';
import { lineKinds, sameLines, type DraftLine } from './pay-statement-rows';
import { attendanceMarkingSince, type PaidEvaluation } from './salaried-pay';

export type NutritionistEvaluations = {
  staffMemberId: string;
  perEvaluationCentavos: number;
  evaluations: PaidEvaluation[];
};

// «mié 16 dic · Mariana Peña · sin marcar», the mark the way E-D35 says it.
const detailOf = (evaluation: PaidEvaluation): string => {
  const held = `${civilListDate(evaluation.day)} · ${evaluation.clientName}`;
  if (evaluation.attendance === 'no_show') return `${held} · faltó`;
  if (
    evaluation.attendance === null &&
    evaluation.day.getTime() >= attendanceMarkingSince.getTime()
  ) {
    return `${held} · sin marcar`;
  }
  return held;
};

const draftOne = async (
  prisma: PrismaClient,
  input: {
    staffMemberId: string;
    evaluation: PaidEvaluation;
    line: DraftLine;
    now: Date;
  },
): Promise<'drafted' | 'unchanged' | 'skipped'> =>
  prisma
    .$transaction(async (transaction) => {
      const day = input.evaluation.day;
      // Independent review: the row lock serializes this with an approval of
      // the same statement (H11), so an approved one is never rewritten.
      await transaction.$queryRaw`
        SELECT "id" FROM "back_office"."pay_statements"
         WHERE "evaluation_id" = ${input.evaluation.evaluationId}::uuid
           AND "deleted_at" IS NULL
           FOR UPDATE`;
      const existing = await transaction.payStatement.findFirst({
        where: { evaluationId: input.evaluation.evaluationId, deletedAt: null },
        select: {
          id: true,
          state: true,
          totalCentavos: true,
          lines: {
            where: { deletedAt: null },
            orderBy: { position: 'asc' },
            select: { kind: true, detail: true, amountCentavos: true },
          },
        },
      });
      const pay = {
        lines: [input.line],
        totalCentavos: input.line.amountCentavos,
      };
      if (existing?.state === 'APPROVED') return 'skipped' as const;
      if (existing !== null && sameLines(existing, pay)) {
        return 'unchanged' as const;
      }
      const lines = {
        create: [
          {
            id: randomUUID(),
            kind: lineKinds[input.line.kind],
            detail: input.line.detail,
            amountCentavos: input.line.amountCentavos,
            position: 0,
            createdAt: input.now,
          },
        ],
      };
      if (existing !== null) {
        await transaction.payStatementLine.updateMany({
          where: { payStatementId: existing.id, deletedAt: null },
          data: { deletedAt: input.now },
        });
        await transaction.payStatement.update({
          where: { id: existing.id },
          data: {
            totalCentavos: pay.totalCentavos,
            updatedAt: input.now,
            lines,
          },
          select: { id: true },
        });
        return 'drafted' as const;
      }
      await transaction.payStatement.create({
        data: {
          id: randomUUID(),
          staffMemberId: input.staffMemberId,
          evaluationId: input.evaluation.evaluationId,
          month: monthOf(day),
          periodStart: day,
          periodEnd: addCivilDays(day, 1),
          totalCentavos: pay.totalCentavos,
          createdAt: input.now,
          updatedAt: input.now,
          lines,
        },
        select: { id: true },
      });
      return 'drafted' as const;
    })
    .catch((error: unknown) => {
      // Another draft of the same Evaluation created it first: that one
      // stands, and this draft has nothing left to do.
      if (databaseCause(error).includes('pay_statements_evaluation_live_key')) {
        return 'skipped' as const;
      }
      return rethrowPeriodOverlap(error);
    });

// AFT-027 (follow-up 339a, owner answers 1 and 6): every Evaluation a
// Nutritionist held is paid, «Asistió», «Faltó» or unmarked, with a statement
// of its own, payable at once. A month she was already paid as a month keeps
// its statement and its Evaluations get none; her month drafts from before
// are withdrawn, and so is the draft of an Evaluation no longer held.
export const draftEvaluationStatements = async (
  prisma: PrismaClient,
  input: {
    window: PayPeriod;
    nutritionists: NutritionistEvaluations[];
    now: Date;
    /** Who also has the classes she gave as a Trainer in the window. */
    keptClasses?: string[];
    // One Evaluation's redraft touches only its own statement.
    only?: string;
  },
): Promise<{ drafted: number }> => {
  let drafted = 0;
  for (const nutritionist of input.nutritionists) {
    const live = await prisma.payStatement.findMany({
      where: {
        staffMemberId: nutritionist.staffMemberId,
        deletedAt: null,
        periodStart: { lt: input.window.until },
        periodEnd: { gt: input.window.from },
      },
      select: {
        id: true,
        state: true,
        evaluationId: true,
        periodStart: true,
        periodEnd: true,
      },
    });
    const held = new Set(
      nutritionist.evaluations.map((evaluation) => evaluation.evaluationId),
    );
    const taught =
      input.keptClasses?.includes(nutritionist.staffMemberId) === true;
    for (const row of live) {
      if (taught && row.evaluationId === null) continue;
      if (input.only !== undefined && row.evaluationId !== input.only) continue;
      const stale =
        row.state === 'DRAFT' &&
        (row.evaluationId === null || !held.has(row.evaluationId));
      if (stale) await withdrawDraft(prisma, row.id, input.now);
    }
    // A day of her classes holds no other statement: the database refuses it.
    const paidMonths = live.filter(
      (row) =>
        (row.state === 'APPROVED' || taught) && row.evaluationId === null,
    );
    for (const evaluation of nutritionist.evaluations) {
      if (input.only !== undefined && evaluation.evaluationId !== input.only) {
        continue;
      }
      const paidAsMonth = paidMonths.some(
        (row) =>
          row.periodStart <= evaluation.day && row.periodEnd > evaluation.day,
      );
      if (paidAsMonth) continue;
      const outcome = await draftOne(prisma, {
        staffMemberId: nutritionist.staffMemberId,
        evaluation,
        line: {
          kind: 'evaluation',
          detail: detailOf(evaluation),
          amountCentavos: nutritionist.perEvaluationCentavos,
        },
        now: input.now,
      });
      if (outcome === 'drafted') drafted += 1;
    }
  }
  return { drafted };
};
