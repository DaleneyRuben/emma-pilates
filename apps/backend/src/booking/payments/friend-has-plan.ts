import type { Prisma } from '../../generated/prisma/client';
import { SubscriptionState } from '../../generated/prisma/client';
import { hasEarlierRealPayment } from './gift-class-history';

/**
 * Booking ADR-0021: a friend who bought first, or who has any Plan running or
 * yet to start, gets no free class. A sale that was voided does not count.
 */
export const boughtOrHasPlan = async (
  transaction: Prisma.TransactionClient,
  input: { clientId: string; today: Date },
): Promise<boolean> =>
  (await hasEarlierRealPayment(transaction, { clientId: input.clientId })) ||
  (await transaction.subscription.findFirst({
    where: {
      clientId: input.clientId,
      state: SubscriptionState.ACTIVE,
      endsOn: { gte: input.today },
    },
    select: { id: true },
  })) !== null;
