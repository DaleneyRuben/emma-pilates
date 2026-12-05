import type { Prisma } from '../../generated/prisma/client';
import { findCoveringSubscription } from './eligible-subscription';

// The Subscription a new Booking or Waitlist Entry would spend.
export async function findSubscriptionForBooking(
  transaction: Prisma.TransactionClient,
  input: { clientId: string; onDate: Date; needsAllowance: boolean },
) {
  const subscription = await findCoveringSubscription(transaction, input);
  if (subscription === null) return null;
  return { id: subscription.id };
}
