import type { Prisma } from '../../generated/prisma/client';
import { FounderMembershipStatus } from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

// A reservation belongs to the sale that priced it. Releasing by client
// frees a place a later sale already took over.
export const repointFounderReservation = (
  transaction: Transaction,
  input: {
    clientId: string;
    purchaseIntentId?: string | null;
    paymentId?: string | null;
  },
): Promise<unknown> =>
  transaction.founderMembership.updateMany({
    where: {
      clientId: input.clientId,
      status: FounderMembershipStatus.RESERVED,
      deletedAt: null,
    },
    data: {
      purchaseIntentId: input.purchaseIntentId ?? null,
      paymentId: input.paymentId ?? null,
    },
  });

// A founder-priced transfer holds its place until the review: a new place is
// reserved in the sale's name, and one she already had follows the new sale.
export const holdFounderPlace = (
  transaction: Transaction,
  input: {
    clientId: string;
    numberToReserve: number | null;
    now: Date;
    purchaseIntentId: string;
    paymentId?: string;
  },
): Promise<unknown> =>
  input.numberToReserve === null
    ? repointFounderReservation(transaction, input)
    : transaction.founderMembership.create({
        data: {
          clientId: input.clientId,
          number: input.numberToReserve,
          since: input.now,
          status: FounderMembershipStatus.RESERVED,
          purchaseIntentId: input.purchaseIntentId,
          paymentId: input.paymentId ?? null,
        },
        select: { id: true },
      });

const reservationSale = (input: {
  purchaseIntentId?: string;
  paymentId?: string;
}): { purchaseIntentId: string } | { paymentId: string } => {
  if (input.purchaseIntentId !== undefined) {
    return { purchaseIntentId: input.purchaseIntentId };
  }
  if (input.paymentId !== undefined) return { paymentId: input.paymentId };
  throw new Error('A founder reservation release names the sale');
};

export const releaseFounderReservationOf = (
  transaction: Transaction,
  input: {
    purchaseIntentId?: string;
    paymentId?: string;
    now: Date;
  },
): Promise<{ count: number }> =>
  transaction.founderMembership.updateMany({
    where: {
      status: FounderMembershipStatus.RESERVED,
      deletedAt: null,
      ...reservationSale(input),
    },
    data: { deletedAt: input.now },
  });
