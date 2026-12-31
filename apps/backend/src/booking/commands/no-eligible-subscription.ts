import type { Prisma } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { hasSpendableExtra } from './net-allowance';

/**
 * Nothing of hers books this class. `planEndsOn` is set when she still has
 * classes and her Plan ends before the class (audit V02-05): the end date is
 * the reason, and the apps name it.
 */
export class NoEligibleSubscriptionError extends Error {
  constructor(readonly planEndsOn: Date | null = null) {
    super('No eligible Subscription');
  }

  get detail(): string {
    return this.planEndsOn === null
      ? this.message
      : `${this.message}: the Plan ends on ${this.planEndsOn.toISOString().slice(0, 10)}`;
  }
}

/** The end of her Plan in force, with classes left, when no Plan covers the day. */
export const findPlanEndBefore = async (
  transaction: Prisma.TransactionClient,
  input: { clientId: string; onDate: Date; now: Date },
): Promise<Date | null> => {
  const day = boliviaDate(input.onDate);
  const plans = await transaction.subscription.findMany({
    where: {
      clientId: input.clientId,
      state: 'ACTIVE',
      startsOn: { lte: day },
      endsOn: { gte: boliviaDate(input.now) },
      guestPasses: { none: { deletedAt: null } },
    },
    orderBy: [{ endsOn: 'desc' }, { id: 'asc' }],
    select: {
      endsOn: true,
      remainingClassAllowance: true,
      allowanceAdjustments: {
        where: { deletedAt: null },
        select: { classes: true },
      },
    },
  });
  if (plans.some((plan) => plan.endsOn >= day)) return null;
  return (
    plans.find(
      (plan) =>
        plan.remainingClassAllowance > 0 ||
        hasSpendableExtra(plan.allowanceAdjustments),
    )?.endsOn ?? null
  );
};
