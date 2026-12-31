import type { Prisma } from '../../generated/prisma/client';

/** A Nutritionist's first pay per Evaluation; one she has stays (V12-5). */
export const startEvaluationPay = async (
  transaction: Prisma.TransactionClient,
  input: {
    staffMemberId: string;
    amountCentavos: number;
    effectiveFrom: Date;
    createdByAccountId: string;
  },
): Promise<boolean> => {
  const kind = 'PER_EVALUATION' as const;
  const existing = await transaction.staffSalary.count({
    where: { staffMemberId: input.staffMemberId, kind, deletedAt: null },
  });
  if (existing > 0) return false;
  await transaction.staffSalary.create({ data: { kind, ...input } });
  return true;
};
