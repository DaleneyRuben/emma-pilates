import type { Prisma } from '../../generated/prisma/client';

// AFT-026: made a Trainer (`from` given), she is paid by month from `from`
// unless she already has a period from before.
export const startMonthlyPayUnlessSet = async (
  transaction: Prisma.TransactionClient,
  staffMemberId: string,
  from: Date | undefined,
): Promise<void> => {
  if (from === undefined) return;
  const periods = await transaction.staffPayPeriod.count({
    where: { staffMemberId, deletedAt: null },
  });
  if (periods > 0) return;
  await transaction.staffPayPeriod.create({
    data: { staffMemberId, period: 'MONTHLY', effectiveFrom: from },
  });
};
