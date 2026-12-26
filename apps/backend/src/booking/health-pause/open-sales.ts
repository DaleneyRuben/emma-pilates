import type { Prisma } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { startAfterOpening } from '../payments/opening-date-moves';
import { loadUnconfirmedSales, saleId } from './load-unconfirmed-sales';
import type { HealthPauseSale } from './plan-health-pause';
import { readSaleMoveDays } from './sale-starts';

type Transaction = Prisma.TransactionClient;

/** Her sales still to confirm, with the start each one has today. */
export const readOpenSales = async (
  transaction: Transaction,
  clientId: string,
  now: Date,
): Promise<HealthPauseSale[]> => {
  const sales: HealthPauseSale[] = [];
  for (const { sale, startsOn } of await loadUnconfirmedSales(
    transaction,
    clientId,
    now,
  )) {
    const days = await readSaleMoveDays(transaction, sale);
    sales.push({
      id: saleId(sale),
      kind: 'paymentId' in sale ? 'payment' : 'purchase_intent',
      startsOn: await startAfterOpening(
        transaction,
        sale,
        addCivilDays(startsOn, days),
      ),
    });
  }
  return sales;
};
