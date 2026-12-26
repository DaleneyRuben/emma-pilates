import type { Prisma } from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

// Only a Booking the pass itself funds spends it: a paid Plan covering the
// same day books first (owner, 2026-11-28) and leaves it unused.
const unspentPassOf = (input: {
  clientId: string;
  subscriptionId: string;
}) => ({
  friendClientId: input.clientId,
  courtesySubscriptionId: input.subscriptionId,
  bookingId: null,
  deletedAt: null,
});

export const wouldSpendGuestPass = async (
  transaction: Transaction,
  input: { clientId: string; subscriptionId: string },
): Promise<boolean> =>
  (await transaction.guestPass.count({ where: unspentPassOf(input) })) > 0;

/** Marks the pass that funded this Booking as used; any other plan is left alone. */
export const spendGuestPass = async (
  transaction: Transaction,
  input: { clientId: string; subscriptionId: string; bookingId: string },
): Promise<void> => {
  await transaction.guestPass.updateMany({
    where: unspentPassOf(input),
    data: { bookingId: input.bookingId },
  });
};
