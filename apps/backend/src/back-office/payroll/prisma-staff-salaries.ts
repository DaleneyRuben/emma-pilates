import { randomUUID } from 'node:crypto';
import {
  AuditActorKind,
  AuditOutcome,
  type PrismaClient,
} from '../../generated/prisma/client';
import { evaluationsWithoutAmount } from './evaluations-without-amount';
import { redraftNutritionistPayOfEvaluation } from './nutritionist-statement-redraft';
import type { StaffSalaryGateway, StaffSalaryKind } from './staff-salaries';

const kinds = {
  monthly: 'MONTHLY',
  per_evaluation: 'PER_EVALUATION',
} as const satisfies Record<StaffSalaryKind, string>;

export const createPrismaStaffSalaries = (
  prisma: PrismaClient,
): StaffSalaryGateway => ({
  findRole: async (staffMemberId) => {
    const member = await prisma.staffMember.findFirst({
      where: { id: staffMemberId, deletedAt: null },
      select: { role: true },
    });
    return member?.role ?? null;
  },

  list: (staffMemberId, kind) =>
    prisma.staffSalary.findMany({
      where: { staffMemberId, kind: kinds[kind], deletedAt: null },
      select: { amountCentavos: true, effectiveFrom: true },
    }),

  unpaidEvaluations: (staffMemberId, now) =>
    evaluationsWithoutAmount(prisma, { staffMemberId, now }),

  // One after another: they are all hers.
  draftEvaluations: async (evaluationIds, now) => {
    for (const evaluationId of evaluationIds) {
      await redraftNutritionistPayOfEvaluation(prisma, evaluationId, now);
    }
  },

  replace: (input) =>
    prisma.$transaction(async (transaction) => {
      await transaction.staffSalary.updateMany({
        where: {
          staffMemberId: input.staffMemberId,
          kind: kinds[input.kind],
          effectiveFrom: input.effectiveFrom,
          deletedAt: null,
        },
        data: { deletedAt: input.now },
      });
      const salary = await transaction.staffSalary.create({
        data: {
          staffMemberId: input.staffMemberId,
          kind: kinds[input.kind],
          amountCentavos: input.amountCentavos,
          effectiveFrom: input.effectiveFrom,
          createdByAccountId: input.actor.accountId,
          createdAt: input.now,
        },
        select: { id: true },
      });
      await transaction.auditRecord.create({
        data: {
          actionCode: 'staff_member.salary_set',
          outcome: AuditOutcome.SUCCEEDED,
          actorKind: AuditActorKind.ACCOUNT,
          actorAccountId: input.actor.accountId,
          actorRole: input.actor.role,
          impersonationId: input.actor.impersonationId,
          targetType: 'staff_member',
          targetId: input.staffMemberId,
          correlationId: randomUUID(),
          metadata: {
            staffSalaryId: salary.id,
            kind: input.kind,
            amountCentavos: input.amountCentavos,
            effectiveFrom: input.effectiveFrom.toISOString().slice(0, 10),
          },
          occurredAt: input.now,
        },
      });
    }),
});
