import type { Prisma } from '../../generated/prisma/client';
import { daysFrom, moveSales } from '../health-pause/later-plans';
import { readOpenSales } from '../health-pause/open-sales';
import { openDaysIn, type CivilRange } from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';

type Transaction = Prisma.TransactionClient;

type Cause = { freezeId: string } | { studioClosureId: string };
type Target = { paymentId: string } | { purchaseIntentId: string };

// The same Freeze or closure may have moved the sale already.
const addMove = async (
  transaction: Transaction,
  cause: Cause,
  target: Target,
  days: number,
): Promise<void> => {
  const more = {
    where: { ...cause, ...target },
    data: { days: { increment: days } },
  };
  const data = { ...cause, ...target, days };
  const { count } =
    'freezeId' in cause
      ? await transaction.freezeMove.updateMany(more)
      : await transaction.studioClosureMove.updateMany(more);
  if (count > 0) return;
  if ('freezeId' in data) await transaction.freezeMove.create({ data });
  else await transaction.studioClosureMove.create({ data });
};

/**
 * Her last plan is longer for the pauses it reached (`carryPausesAhead`): a
 * sale nobody confirmed yet starts that many days later, or it would cut it.
 */
export const moveSalesPastPauses = async (
  transaction: Transaction,
  input: {
    clientId: string;
    gained: CivilRange | null;
    cause: Cause;
    now: Date;
  },
): Promise<void> => {
  const { clientId, gained, cause, now } = input;
  if (gained === null) return;
  const closed = await readClosedDays(transaction);
  const sales = await readOpenSales(transaction, clientId, now);
  const days = openDaysIn(gained, closed);
  for (const sale of moveSales(sales, () => days, gained.endsOn, closed)) {
    const { startsOn } = sales.find(({ id }) => id === sale.id)!;
    await addMove(
      transaction,
      cause,
      sale.kind === 'payment'
        ? { paymentId: sale.id }
        : { purchaseIntentId: sale.id },
      daysFrom(startsOn, sale.startsOn),
    );
  }
};
