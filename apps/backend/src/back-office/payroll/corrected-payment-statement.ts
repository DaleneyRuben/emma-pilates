import type { Prisma } from '../../generated/prisma/client';

type Correction = {
  salaryPaymentId: string;
  /** Who the payment is for now. */
  staffMemberId: string;
  actorAccountId: string;
  now: Date;
};

/**
 * A payment corrected to another person paid nobody's statement: the first
 * person's goes back to unpaid (audit V03-06). Corrected back to her, the
 * statement it had paid is paid again, so she is never paid twice. Returns
 * what its audit records.
 */
export const settleCorrectedPayment = async (
  transaction: Prisma.TransactionClient,
  input: Correction,
): Promise<Record<string, string>> => {
  const { salaryPaymentId, staffMemberId, now } = input;
  const linked = await transaction.payStatement.findFirst({
    where: {
      salaryPaymentId,
      deletedAt: null,
      staffMemberId: { not: staffMemberId },
    },
    select: { id: true },
  });
  if (linked !== null) {
    await transaction.payStatement.update({
      where: { id: linked.id },
      data: {
        state: 'DRAFT',
        salaryPaymentId: null,
        approvedByAccountId: null,
        approvedAt: null,
        updatedAt: now,
      },
    });
  }
  const reopened = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'salary_payment.updated',
      targetId: salaryPaymentId,
    },
    select: { metadata: true },
  });
  const paidAgain = await transaction.payStatement.updateMany({
    where: {
      id: {
        in: reopened.flatMap(({ metadata }) => {
          const { reopenedPayStatementId: id } = metadata as {
            reopenedPayStatementId?: unknown;
          };
          return typeof id === 'string' ? [id] : [];
        }),
      },
      staffMemberId,
      state: 'DRAFT',
      deletedAt: null,
    },
    data: {
      state: 'APPROVED',
      salaryPaymentId,
      approvedByAccountId: input.actorAccountId,
      approvedAt: now,
      updatedAt: now,
    },
  });
  return {
    ...(linked === null ? {} : { reopenedPayStatementId: linked.id }),
    ...(paidAgain.count === 0 ? {} : { payStatement: 'paid_again' }),
  };
};
