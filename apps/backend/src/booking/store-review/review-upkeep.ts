import type { PrismaClient } from '../../generated/prisma/client';
import { runInStoreReviewScope } from '../../database/store-review-scope';
import { activeAdministrator } from '../../system-identity/authentication/acting-principals';
import { createPrismaEvaluationCommands } from '../evaluations/prisma-evaluation-commands';
import { createPrismaSessionMaterializer } from '../sessions/prisma-session-materializer';
import { fillReviewClasses, fillReviewEvaluations } from './review-agenda';
import { keepClasses } from './review-plans';
import {
  fictitiousClients,
  findReviewBranch,
  reviewClientAccounts,
} from './review-studio';

export type StoreReviewUpkeep = {
  reviewBranch: boolean;
  sessions: number;
  slots: number;
  plans: number;
  bookings: number;
  evaluations: number;
};

const fictitiousEmails = new Set(fictitiousClients.map((c) => c.email));

// AFT-039: the worker's own sweeps read the real studio only, so the review
// Branch keeps its 14 days ahead here. The materializers run behind the wall
// on the review side (they see only its schedules and blocks), the reviewer's
// and the fictitious Clients' Plans are kept, and the fictitious Clients book
// the new days. Idempotent: a second pass in the same hour changes nothing.
export const keepStoreReviewStudio = async (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
): Promise<StoreReviewUpkeep> => {
  const branch = await findReviewBranch(prisma);
  const idle = {
    reviewBranch: false,
    sessions: 0,
    slots: 0,
    plans: 0,
    bookings: 0,
    evaluations: 0,
  };
  if (branch === null || branch.archivedAt !== null) return idle;
  const now = dependencies.now();
  const sessions = await runInStoreReviewScope('review', () =>
    createPrismaSessionMaterializer(prisma, {
      now: dependencies.now,
    }).materializeSessions(),
  );
  const slots = await runInStoreReviewScope('review', () =>
    createPrismaEvaluationCommands(prisma, {
      now: dependencies.now,
    }).materializeAvailability(),
  );

  const accounts = await reviewClientAccounts(prisma);
  const administrator = await runInStoreReviewScope('all', () =>
    activeAdministrator(prisma),
  );
  let plans = 0;
  if (administrator !== null) {
    for (const account of accounts) {
      const kept = await runInStoreReviewScope('all', () =>
        keepClasses(
          prisma,
          {
            clientId: account.clientId,
            fictitious: fictitiousEmails.has(account.email),
          },
          { now, administrator },
        ),
      );
      if (kept !== 'kept' && kept !== 'blocked') plans += 1;
    }
  }

  const people = accounts.filter((account) =>
    fictitiousEmails.has(account.email),
  );
  const classes = await runInStoreReviewScope('review', () =>
    fillReviewClasses(prisma, { branchId: branch.id, now, people }),
  );
  const evaluations = await runInStoreReviewScope('review', () =>
    fillReviewEvaluations(prisma, { branchId: branch.id, now, people }),
  );
  return {
    reviewBranch: true,
    sessions: sessions.created,
    slots: slots.created,
    plans,
    bookings: classes.booked,
    evaluations: evaluations.booked,
  };
};
