import { retrySerializable } from '../../database/retry-serializable';
import { createTurns } from '../../database/take-turns';
import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { lockFounderPlaces } from './prisma-founder-membership';

// As many tries as Bookings racing for one Session get (OBS20): losing a
// round is no reason to lose a sale.
const saleAttempts = 20;

// Shared by every sale this process writes, whichever command starts it. One
// works while the next has its transaction open and waits for the lock, so
// no round trip is lost between them. A sale stuck for as long as a
// transaction may wait to start (prismaTransactionOptions) is not waited for.
const takeSaleTurn = createTurns({
  atOnce: 2,
  patienceMilliseconds: 10_000,
});

export type SaleTransaction = <Result>(
  work: (transaction: Prisma.TransactionClient) => Promise<Result>,
) => Promise<Result>;

// ADR-0117. On the small tables of a studio PostgreSQL finds a Serializable
// conflict between almost any two sales, even of different Clients, so
// running them side by side only makes them start over. Every write on a
// purchase goes one after another instead, behind the founder places' lock.
export const createSaleTransaction =
  (
    prisma: PrismaClient,
    /** For the one that writes a row per Client, longer than a sale takes. */
    options: { timeout?: number } = {},
  ): SaleTransaction =>
  (work) =>
    takeSaleTurn(() =>
      retrySerializable(
        () =>
          prisma.$transaction(
            async (transaction) => {
              await lockFounderPlaces(transaction);
              return work(transaction);
            },
            { isolationLevel: 'Serializable', ...options },
          ),
        { maxAttempts: saleAttempts },
      ),
    );
