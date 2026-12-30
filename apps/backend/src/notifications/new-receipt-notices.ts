import type { PrismaClient } from '../generated/prisma/client';

const keyPrefix = 'payment-regularization:';

type Reader = Pick<PrismaClient, 'notification' | 'paymentRegularization'>;

export type NewReceipt = {
  state: 'pending' | 'approved' | 'rejected';
  decidedAt: Date | null;
  decidedByAccountId: string | null;
};

/**
 * The receipt notices about a new receipt of an observed Payment (booking
 * ADR-0015), keyed by notification id. Its Payment was confirmed before, so
 * the new receipt has its own decision (audit V01-6).
 */
export const readNewReceipts = async (
  prisma: Reader,
  noticeIds: string[],
): Promise<Map<string, NewReceipt>> => {
  if (noticeIds.length === 0) return new Map();
  const notices = await prisma.notification.findMany({
    where: {
      id: { in: noticeIds },
      businessEventKey: { startsWith: keyPrefix },
    },
    select: { id: true, businessEventKey: true },
  });
  if (notices.length === 0) return new Map();
  const receiptOf = (key: string) => key.slice(keyPrefix.length);
  const receipts = await prisma.paymentRegularization.findMany({
    where: {
      id: { in: notices.map((row) => receiptOf(row.businessEventKey)) },
    },
    select: {
      id: true,
      state: true,
      decidedAt: true,
      decidedByAccountId: true,
    },
  });
  return new Map(
    notices.flatMap((notice) => {
      const receipt = receipts.find(
        (row) => row.id === receiptOf(notice.businessEventKey),
      );
      return receipt === undefined
        ? []
        : [
            [
              notice.id,
              { ...receipt, state: receipt.state as NewReceipt['state'] },
            ] as const,
          ];
    }),
  );
};
