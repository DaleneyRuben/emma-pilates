import type { Prisma } from '../../generated/prisma/client';
import { BackOfficeError } from '../back-office-errors';

/**
 * Audit V01-7: a close is never edited, so a sale recorded while the drawer
 * was counted is shown before anything is saved. A day somebody already closed
 * says so, whatever its cash is now.
 */
export const requireSeenCash = async (
  transaction: Prisma.TransactionClient,
  day: { branchId: string; businessDate: Date; expectedCentavos: number },
  seenCentavos: number | undefined,
): Promise<void> => {
  if (seenCentavos === undefined || seenCentavos === day.expectedCentavos) {
    return;
  }
  const closed = await transaction.cashClose.count({
    where: { branchId: day.branchId, businessDate: day.businessDate },
  });
  throw new BackOfficeError(
    closed > 0 ? 'cash_close_already_recorded' : 'cash_close_expected_changed',
  );
};
