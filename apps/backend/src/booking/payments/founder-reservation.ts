import type { Prisma } from '../../generated/prisma/client';
import {
  FounderMembershipStatus,
  PurchaseIntentState,
} from '../../generated/prisma/client';

type Transaction = Prisma.TransactionClient;

/** How long the desk's QR keeps a place (owner, 2026-12-23). */
export const deskHoldMilliseconds = 15 * 60 * 1_000;

// A place held while the desk shows the QR has no sale yet: neither a
// Purchase Intent nor a Payment names it. `since` is when it was taken.
export const deskHold = {
  status: FounderMembershipStatus.RESERVED,
  deletedAt: null,
  purchaseIntentId: null,
  paymentId: null,
} satisfies Prisma.FounderMembershipWhereInput;

// The place of a purchase never sent ends with the deadline of the purchase it
// names, before the job that expires it runs. One she kept to choose another
// Plan names her first purchase (`keepFounderPlace`).
const lapsedPurchasePlace = (
  now: Date,
): Prisma.FounderMembershipWhereInput => ({
  status: FounderMembershipStatus.RESERVED,
  deletedAt: null,
  paymentId: null,
  purchaseIntent: {
    is: {
      state: { not: PurchaseIntentState.SUBMITTED },
      expiresAt: { lte: now },
    },
  },
});

/** Its time is over: it is nobody's place, though no sale has cleared it. */
export const lapsedHold = (now: Date): Prisma.FounderMembershipWhereInput => ({
  OR: [
    {
      ...deskHold,
      since: { lte: new Date(now.getTime() - deskHoldMilliseconds) },
    },
    lapsedPurchasePlace(now),
  ],
});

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

/**
 * She closes her purchase to choose another Plan (booking ADR-0020). The place
 * goes back to the first purchase it was reserved for, so it ends at that
 * deadline however many times she changes. False when that deadline passed.
 */
export const keepFounderPlace = async (
  transaction: Transaction,
  input: { clientId: string; purchaseIntentId: string; now: Date },
): Promise<boolean> => {
  const place = await transaction.founderMembership.findFirst({
    where: {
      status: FounderMembershipStatus.RESERVED,
      deletedAt: null,
      purchaseIntentId: input.purchaseIntentId,
    },
    select: { id: true, since: true },
  });
  if (place === null) return false;
  // `since` never moves, so what she bought from then on is this place's.
  const first = await transaction.purchaseIntent.findFirst({
    where: { clientId: input.clientId, createdAt: { gte: place.since } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, expiresAt: true },
  });
  if (first === null || first.expiresAt <= input.now) return false;
  await transaction.founderMembership.update({
    where: { id: place.id },
    data: { purchaseIntentId: first.id },
    select: { id: true },
  });
  return true;
};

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
