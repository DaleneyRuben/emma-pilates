import type { Prisma } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';

type Transaction = Prisma.TransactionClient;

// Booking ADR-0015: a live Observation on her Plan's Payment holds the
// Subscription. Booking, waitlist join, promotion, and reschedule refuse.
export const subscriptionHeldMessage = 'Subscription is on hold';

export type FindHeldSubscription = (input: {
  clientId: string;
  onDate: Date;
}) => Promise<{ id: string } | null>;

export const findHeldSubscription = (
  transaction: Transaction,
  input: { clientId: string; onDate: Date },
) =>
  transaction.subscription.findFirst({
    where: {
      clientId: input.clientId,
      state: 'ACTIVE',
      startsOn: { lte: boliviaDate(input.onDate) },
      endsOn: { gte: boliviaDate(input.onDate) },
      payment: { observations: { some: { endedAt: null } } },
    },
    select: { id: true },
  });

export const assertNotHeld = async (
  find: FindHeldSubscription | undefined,
  input: { clientId: string; onDate: Date },
): Promise<void> => {
  if (find !== undefined && (await find(input)) !== null) {
    throw new Error(subscriptionHeldMessage);
  }
};
