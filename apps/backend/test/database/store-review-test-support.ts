import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { isolateStoreReview } from '../../src/database/store-review-isolation';
import {
  runInStoreReviewScope,
  type StoreReviewScope,
} from '../../src/database/store-review-scope';
import { PrismaClient } from '../../src/generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { bookingClock, createFixture } from './booking-command-test-support';
import {
  type DatabaseTestContext,
  startDatabaseTestContext,
} from './database-test-context';

export type StudioSide = Awaited<ReturnType<typeof createFixture>>;

// AFT-039: one real Branch and the hidden review Branch, each with a Trainer,
// a Session ahead and a Client with a Plan. On the review side the Branch,
// the Client's and the Trainer's Accounts carry the store-review mark.
export const startStoreReviewWorld = async () => {
  const context: DatabaseTestContext = await startDatabaseTestContext();
  const raw = new PrismaClient({ adapter: new PrismaPg(context.pool) });
  const prisma = isolateStoreReview(raw);
  const real = await createFixture(raw, { now: bookingClock });
  const review = await createFixture(raw, { now: bookingClock });
  await raw.branch.update({
    where: { id: review.branchId },
    data: { name: 'Sede Revisión', storeReview: true },
  });
  await raw.account.update({
    where: { id: review.accountId },
    data: { storeReview: true },
  });
  await raw.account.create({
    data: {
      email: `${randomUUID()}@example.com`,
      staffMemberId: review.trainerId,
      storeReview: true,
    },
  });
  const clientPrincipal = (side: StudioSide): AuthenticatedPrincipal => ({
    accountId: side.accountId,
    authenticationSessionId: randomUUID(),
    identity: { kind: 'client', clientId: side.clientId },
  });
  const as = <T>(scope: StoreReviewScope, work: () => Promise<T>) =>
    runInStoreReviewScope(scope, work);
  return {
    raw,
    prisma,
    real,
    review,
    clientPrincipal,
    as,
    stop: async () => {
      await raw.$disconnect();
      await context.stop();
    },
  };
};

export type StoreReviewWorld = Awaited<
  ReturnType<typeof startStoreReviewWorld>
>;
