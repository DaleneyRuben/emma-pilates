import type { Prisma } from '../../generated/prisma/client';
import {
  PaymentState,
  PurchaseIntentState,
} from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { startAfterOpening } from '../payments/opening-date-moves';
import { saleKey, type SaleKey } from './load-unconfirmed-sales';

type Transaction = Prisma.TransactionClient;

/**
 * Days the health pauses, the approved Freezes and the closed days moved an unconfirmed sale.
 * A health pause taken off counts too: it left in its own row whatever brings
 * the sale back, also what a Freeze it removed had moved.
 */
export const readSaleMoveDays = async (
  transaction: Transaction,
  sale: SaleKey,
): Promise<number> => {
  const moves = { where: sale, _sum: { days: true } } as const;
  const [forHealth, frozen, closed] = await Promise.all([
    transaction.healthPauseSaleMove.aggregate(moves),
    transaction.freezeMove.aggregate(moves),
    transaction.studioClosureMove.aggregate(moves),
  ]);
  return [forHealth, frozen, closed].reduce(
    (total, { _sum }) => total + (_sum.days ?? 0),
    0,
  );
};

const movedStart = async (
  transaction: Transaction,
  sale: SaleKey,
  startsOn: Date,
): Promise<Date> =>
  startAfterOpening(
    transaction,
    sale,
    addCivilDays(startsOn, await readSaleMoveDays(transaction, sale)),
  );

/** The day a transfer under review starts, once every pause moved it. */
export const saleStartsOn = async (
  transaction: Transaction,
  payment: { id: string; purchaseIntentId: string | null; startsOn: Date },
): Promise<Date> => movedStart(transaction, saleKey(payment), payment.startsOn);

/**
 * The start her founder gap is judged on: a later opening is the studio's
 * delay, never hers.
 */
export const saleStartForGap = async (
  transaction: Transaction,
  payment: { id: string; purchaseIntentId: string | null; startsOn: Date },
): Promise<Date> =>
  addCivilDays(
    payment.startsOn,
    await readSaleMoveDays(transaction, saleKey(payment)),
  );

/**
 * A sale nobody confirmed yet, with the start its plan will have. A Payment
 * already decided keeps the day it was sold for.
 */
export const withMovedStart = async <
  Sale extends { id: string; startsOn: Date; state: string },
>(
  transaction: Transaction,
  sale: Sale & { purchaseIntentId?: string | null },
): Promise<Sale> => {
  if (
    sale.state !== PaymentState.PENDING &&
    sale.state !== PurchaseIntentState.OPEN
  ) {
    return sale;
  }
  const key: SaleKey =
    sale.purchaseIntentId === undefined
      ? { purchaseIntentId: sale.id }
      : saleKey({ id: sale.id, purchaseIntentId: sale.purchaseIntentId });
  return {
    ...sale,
    startsOn: await movedStart(transaction, key, sale.startsOn),
  };
};
