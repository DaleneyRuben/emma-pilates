import type { Prisma } from '../../generated/prisma/client';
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
