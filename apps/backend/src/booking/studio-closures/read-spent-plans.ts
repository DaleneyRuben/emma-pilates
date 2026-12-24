import type { Prisma } from '../../generated/prisma/client';
import {
  BookingState,
  PaymentMethod,
  SubscriptionState,
} from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { netAllowanceClasses } from '../commands/net-allowance';
import { sessionsWhere, type BranchClosure } from './closure-agenda';

/**
 * The Plans running today with no classes left (owner, 2026-12-23): closing
 * days does not move the Plan behind one of them. A class the closure gives
 * back counts as left. So does a class still to come on a Guest Pass or a
 * courtesy, which keep theirs when a renewal cuts them (booking ADR-0023).
 */
export const readSpentPlans = async (
  transaction: Prisma.TransactionClient,
  closure: BranchClosure,
  now: Date,
): Promise<ReadonlySet<string>> => {
  const plans = await transaction.subscription.findMany({
    where: {
      state: SubscriptionState.ACTIVE,
      endedByVoid: false,
      startsOn: { lte: boliviaDate(now) },
      endsOn: { gte: boliviaDate(now) },
      remainingClassAllowance: 0,
      bookings: {
        none: {
          state: BookingState.BOOKED,
          session: sessionsWhere(closure, now),
        },
      },
      NOT: {
        payment: { method: PaymentMethod.COURTESY },
        bookings: {
          some: {
            state: BookingState.BOOKED,
            session: { startsAt: { gt: now } },
          },
        },
      },
    },
    select: {
      id: true,
      allowanceAdjustments: {
        where: { deletedAt: null },
        select: { classes: true },
      },
    },
  });
  return new Set(
    plans
      .filter(
        ({ allowanceAdjustments }) =>
          netAllowanceClasses(allowanceAdjustments) <= 0,
      )
      .map(({ id }) => id),
  );
};
