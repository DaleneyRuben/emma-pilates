import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import type { FreezeMoveFact } from './later-plans';

type Transaction = Prisma.TransactionClient;

// A sale that is a plan by now keeps the key it was moved with.
export const loadFreezeMoves = async (
  transaction: Transaction,
  clientId: string,
  planOfSale: ReadonlyMap<string, string>,
): Promise<FreezeMoveFact[]> =>
  (
    await transaction.freezeMove.findMany({
      where: { freeze: { clientId } },
      select: {
        freezeId: true,
        subscriptionId: true,
        paymentId: true,
        purchaseIntentId: true,
        days: true,
      },
    })
  ).map((move) => {
    const sale = move.paymentId ?? move.purchaseIntentId;
    return {
      freezeId: move.freezeId,
      targetId: move.subscriptionId ?? planOfSale.get(sale!) ?? sale!,
      days: move.days,
    };
  });

/**
 * A plan or a sale sold while a health pause had days of a Freeze taken off
 * was given its start without them, so it follows the paused plan both ways,
 * also once that Freeze came back, and no date holds it: it may start before
 * the day it was sold for.
 */
export const loadSoldWithoutFreeze = async (
  transaction: Transaction,
  clientId: string,
  sold: readonly { id: string; soldAt: Date }[],
): Promise<FreezeMoveFact[]> => {
  const effects = await transaction.healthPauseFreezeEffect.findMany({
    where: { freeze: { clientId }, stateBefore: FreezeState.APPROVED },
    select: { freezeId: true, createdAt: true, restoredAt: true },
  });
  return effects.flatMap(({ freezeId, createdAt, restoredAt }) =>
    sold
      .filter(
        ({ soldAt }) =>
          soldAt >= createdAt && (restoredAt === null || soldAt <= restoredAt),
      )
      .map(({ id }) => ({ freezeId, targetId: id, days: Infinity })),
  );
};
