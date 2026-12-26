import type { Prisma } from '../../generated/prisma/client';
import { boliviaInstant } from '../../time/bolivia-time';
import type { CivilRange } from './closed-days';

type Transaction = Prisma.TransactionClient;

export type BranchClosure = CivilRange & { branchId: string };

const dayMinutes = 24 * 60;

// What is still to start on those days. A class under way is let finish.
const stillToStart = ({ startsOn, endsOn }: CivilRange, now: Date) => ({
  gt: now,
  gte: boliviaInstant(startsOn, 0),
  lt: boliviaInstant(endsOn, dayMinutes),
});

/** The classes the closure cancels. */
export const sessionsWhere = (
  closure: BranchClosure,
  now: Date,
): Prisma.SessionWhereInput => ({
  branchId: closure.branchId,
  state: 'SCHEDULED',
  startsAt: stillToStart(closure, now),
});

const evaluationsWhere = (
  closure: BranchClosure,
  now: Date,
): Prisma.EvaluationWhereInput => ({
  state: 'BOOKED',
  slotReleasedAt: null,
  slot: {
    branchId: closure.branchId,
    startsAt: stillToStart(closure, now),
  },
});

export const countAgenda = async (
  transaction: Transaction,
  closure: BranchClosure,
  now: Date,
): Promise<{ classes: number; bookings: number; evaluations: number }> => {
  const session = sessionsWhere(closure, now);
  const [classes, bookings, evaluations] = await Promise.all([
    transaction.session.count({ where: session }),
    transaction.booking.count({ where: { state: 'BOOKED', session } }),
    transaction.evaluation.count({ where: evaluationsWhere(closure, now) }),
  ]);
  return { classes, bookings, evaluations };
};

export const sessionsToCancel = async (
  transaction: Transaction,
  closure: BranchClosure,
  now: Date,
): Promise<string[]> => {
  const rows = await transaction.session.findMany({
    where: sessionsWhere(closure, now),
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  return rows.map(({ id }) => id);
};

export const evaluationsToCancel = async (
  transaction: Transaction,
  closure: BranchClosure,
  now: Date,
): Promise<string[]> => {
  const rows = await transaction.evaluation.findMany({
    where: evaluationsWhere(closure, now),
    orderBy: [{ slot: { startsAt: 'asc' } }, { id: 'asc' }],
    select: { id: true },
  });
  return rows.map(({ id }) => id);
};

/** Withdraws the Evaluation slots left, so nobody books a closed day. */
export const withdrawSlotsOfBranch = async (
  transaction: Transaction,
  closure: BranchClosure,
  now: Date,
): Promise<void> => {
  await transaction.evaluationSlot.updateMany({
    where: {
      branchId: closure.branchId,
      state: 'PUBLISHED',
      startsAt: stillToStart(closure, now),
      evaluations: { none: { state: 'BOOKED', slotReleasedAt: null } },
    },
    data: { state: 'WITHDRAWN', withdrawnAt: now },
  });
};
