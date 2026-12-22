import type { Prisma } from '../../generated/prisma/client';
import type { FreezeMoveFact } from './later-plans';
import { lostFreezes, type StoredHealthPause } from './stored-health-pause';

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
 * A plan or a sale sold once the pause had taken days off a Freeze was given
 * its start without them, so it follows the paused plan both ways and no date
 * holds it: with fewer paused days it starts before the day it was sold for.
 */
export const soldWithoutLostFreezes = (
  current: StoredHealthPause | null,
  sold: readonly { id: string; soldAt: Date }[],
): FreezeMoveFact[] => {
  if (current === null) return [];
  const lost = new Set(lostFreezes(current));
  return current.freezeEffects
    .filter((effect) => lost.has(effect.freezeId))
    .flatMap(({ freezeId, createdAt }) =>
      sold
        .filter(({ soldAt }) => soldAt >= createdAt)
        .map(({ id }) => ({ freezeId, targetId: id, days: Infinity })),
    );
};
