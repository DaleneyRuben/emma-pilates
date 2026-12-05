import type { Prisma } from '../../generated/prisma/client';
import { consumeOneClass, linkConsumptionToBooking } from './consume-allowance';

type Transaction = Prisma.TransactionClient;

// Spends one class for a Booking, base first, then an extra class, which is
// linked to the Booking so cancelling it gives that class back. Returns null
// when neither pool holds one. Booking ADR-0016: there is no weekly cap.
export const fundBooking = async (
  transaction: Transaction,
  input: {
    subscriptionId: string;
    clientId: string;
    authorAccountId: string;
    now: Date;
    createBooking: () => Promise<{ id: string }>;
  },
): Promise<{ id: string } | null> => {
  const source = await consumeOneClass(transaction, {
    subscriptionId: input.subscriptionId,
    clientId: input.clientId,
    authorAccountId: input.authorAccountId,
    now: input.now,
  });
  if (source === null) return null;

  const booking = await input.createBooking();
  if (source === 'extra') {
    await linkConsumptionToBooking(transaction, {
      subscriptionId: input.subscriptionId,
      bookingId: booking.id,
    });
  }
  return booking;
};
