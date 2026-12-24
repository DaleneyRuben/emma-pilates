import type { Prisma } from '../../generated/prisma/client';
import { standingPlanWhere } from './gift-class-history';

/**
 * Owner, 2026-12-24 (R22, booking ADR-0021): every friend who uses the code of
 * a Client, activates her account and buys her first Plan wins that Client a
 * class, whether or not she got a free one, and whichever came last: the code
 * the desk adds, the account or the sale.
 */
export const wonRewardWhere = {
  deletedAt: null,
  referrerClient: { deletedAt: null },
  client: {
    deletedAt: null,
    account: { activatedAt: { not: null }, deletedAt: null },
    payments: { some: standingPlanWhere },
  },
} satisfies Prisma.ClientAcquisitionWhereInput;

/** Whose class it is and the sale that won it, or null when there is none. */
export const readWonReward = async (
  transaction: Pick<Prisma.TransactionClient, 'clientAcquisition'>,
  friendClientId: string,
): Promise<{ hostClientId: string; saleId: string } | null> => {
  const acquisition = await transaction.clientAcquisition.findFirst({
    where: { ...wonRewardWhere, clientId: friendClientId },
    select: {
      referrerClientId: true,
      client: {
        select: {
          payments: {
            where: standingPlanWhere,
            orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
            select: { id: true },
            take: 1,
          },
        },
      },
    },
  });
  const hostClientId = acquisition?.referrerClientId ?? null;
  const sale = acquisition?.client.payments[0];
  return hostClientId === null || sale === undefined
    ? null
    : { hostClientId, saleId: sale.id };
};
