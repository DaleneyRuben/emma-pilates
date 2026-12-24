import type { Prisma } from '../../generated/prisma/client';
import { standingPlanWhere } from './gift-class-history';
import { readReturnedTo } from './reward-without-pass';

/**
 * Owner, 2026-12-24 (R22, booking ADR-0021): every friend who uses the code of
 * a Client, activates her account and buys her first Plan wins that Client a
 * class, whether or not she got a free one, and whichever came last: the code
 * the desk adds, the account or the sale. It stays won if the friend closes
 * her account later.
 */
export const friendWonWhere = {
  account: { activatedAt: { not: null } },
  payments: { some: standingPlanWhere },
} satisfies Prisma.ClientWhereInput;

export const wonRewardWhere = {
  deletedAt: null,
  referrerClient: { deletedAt: null },
  client: friendWonWhere,
} satisfies Prisma.ClientAcquisitionWhereInput;

/** Whose class it is and the sale that won it, or null when there is none. */
export const readWonReward = async (
  transaction: Prisma.TransactionClient,
  friendClientId: string,
): Promise<{ hostClientId: string; saleId: string } | null> => {
  const friend = await transaction.client.findFirst({
    where: { ...friendWonWhere, id: friendClientId },
    select: {
      acquisitions: {
        where: { deletedAt: null },
        select: { referrerClientId: true },
        take: 1,
      },
      payments: {
        where: standingPlanWhere,
        orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
        select: { id: true },
        take: 1,
      },
    },
  });
  const sale = friend?.payments[0];
  if (sale === undefined) return null;
  const hostClientId =
    (await readReturnedTo(transaction, friendClientId)) ??
    friend?.acquisitions[0]?.referrerClientId ??
    null;
  if (hostClientId === null) return null;
  const host = await transaction.client.findFirst({
    where: { id: hostClientId, deletedAt: null },
    select: { id: true },
  });
  return host === null ? null : { hostClientId, saleId: sale.id };
};
