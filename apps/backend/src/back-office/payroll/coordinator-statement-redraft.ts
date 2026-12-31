import type { PrismaClient } from '../../generated/prisma/client';
import { coordinatorPay } from './coordinator-pay';
import { isWholeMonth } from './pay-period';
import { replaceDraft, withdrawDraft } from './pay-statement-drafts';
import { paidRoleOf } from './pay-statement-rows';
import type { CoordinatorMonthFacts } from './prisma-pay-statements';

/**
 * Owner, 2026-12-31: a Coordinator's draft is worked out again right before
 * it is paid, as the hourly job does, so a sale voided since then pays no
 * commission. It keeps its id; with nothing left to pay it is withdrawn. An
 * approved one is never touched, nor what another Role of hers left drafted.
 */
export const redraftCoordinatorStatement = async (
  prisma: PrismaClient,
  input: {
    statementId: string;
    now: Date;
    factsOfMonth?: (from: Date, until: Date) => Promise<CoordinatorMonthFacts>;
  },
): Promise<void> => {
  if (input.factsOfMonth === undefined) return;
  const draft = await prisma.payStatement.findFirst({
    where: {
      id: input.statementId,
      deletedAt: null,
      state: 'DRAFT',
      evaluationId: null,
      staffMember: { role: 'COORDINATOR' },
    },
    select: {
      staffMemberId: true,
      periodStart: true,
      periodEnd: true,
      staffMember: { select: { role: true } },
      lines: { where: { deletedAt: null }, select: { kind: true } },
    },
  });
  if (draft === null || paidRoleOf(draft) !== 'COORDINATOR') return;
  const period = { from: draft.periodStart, until: draft.periodEnd };
  if (!isWholeMonth(period)) return;
  const facts = await input.factsOfMonth(period.from, period.until);
  const coordinator = facts.coordinators.find(
    (row) => row.staffMemberId === draft.staffMemberId,
  );
  // She was not Coordinator that month, or has no access now.
  if (coordinator === undefined) return;
  const pay = coordinatorPay({ ...facts, ...coordinator });
  if (pay.lines.length === 0) {
    await withdrawDraft(prisma, input.statementId, input.now);
    return;
  }
  await prisma.$transaction((transaction) =>
    replaceDraft(transaction, {
      staffMemberId: draft.staffMemberId,
      period,
      mode: 'worker',
      lines: pay.lines,
      totalCentavos: pay.totalCentavos,
      now: input.now,
    }),
  );
};
