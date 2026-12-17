import { randomUUID } from 'node:crypto';
import {
  AuditActorKind,
  AuditOutcome,
  type PrismaClient,
} from '../../generated/prisma/client';
import type { StaffPayPeriodGateway } from './staff-pay-periods';

export const createPrismaStaffPayPeriods = (
  prisma: PrismaClient,
): StaffPayPeriodGateway => ({
  findRole: async (staffMemberId) => {
    const member = await prisma.staffMember.findFirst({
      where: { id: staffMemberId, deletedAt: null },
      select: { role: true },
    });
    return member?.role ?? null;
  },

  list: (staffMemberId) =>
    prisma.staffPayPeriod.findMany({
      where: { staffMemberId, deletedAt: null },
      select: { period: true, effectiveFrom: true, createdAt: true },
    }),

  change: (input) =>
    prisma.$transaction(async (transaction) => {
      await transaction.staffPayPeriod.updateMany({
        where: {
          staffMemberId: input.staffMemberId,
          effectiveFrom: { gt: input.today },
          deletedAt: null,
        },
        data: { deletedAt: input.now },
      });
      const created =
        input.period === null || input.effectiveFrom === null
          ? null
          : await transaction.staffPayPeriod.create({
              data: {
                staffMemberId: input.staffMemberId,
                period: input.period,
                effectiveFrom: input.effectiveFrom,
                createdByAccountId: input.actor.accountId,
                createdAt: input.now,
              },
              select: { id: true },
            });
      await transaction.auditRecord.create({
        data: {
          actionCode: 'staff_member.pay_period_changed',
          outcome: AuditOutcome.SUCCEEDED,
          actorKind: AuditActorKind.ACCOUNT,
          actorAccountId: input.actor.accountId,
          actorRole: input.actor.role,
          impersonationId: input.actor.impersonationId,
          targetType: 'staff_member',
          targetId: input.staffMemberId,
          correlationId: randomUUID(),
          metadata: {
            staffPayPeriodId: created?.id ?? null,
            period: input.period,
            effectiveFrom:
              input.effectiveFrom?.toISOString().slice(0, 10) ?? null,
          },
          occurredAt: input.now,
        },
      });
    }),
});
