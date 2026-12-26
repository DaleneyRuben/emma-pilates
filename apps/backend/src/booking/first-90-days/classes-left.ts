import type { PrismaClient } from '../../generated/prisma/client';
import { netAllowanceClasses } from '../commands/net-allowance';
import { coveredPlan } from './covered-plan';

/**
 * Classes each Client can still book, extra ones too, over every Plan that has
 * not ended, one paid ahead included.
 */
export const classesLeftOf = async (
  prisma: PrismaClient,
  clientIds: readonly string[],
  today: Date,
): Promise<Map<string, number>> => {
  const plans = await prisma.subscription.findMany({
    where: {
      ...coveredPlan(prisma),
      clientId: { in: [...clientIds] },
      endsOn: { gte: today },
    },
    select: {
      clientId: true,
      remainingClassAllowance: true,
      allowanceAdjustments: {
        where: { deletedAt: null },
        select: { classes: true },
      },
    },
  });
  const left = new Map<string, number>();
  for (const plan of plans) {
    const classes =
      plan.remainingClassAllowance +
      Math.max(0, netAllowanceClasses(plan.allowanceAdjustments));
    left.set(plan.clientId, (left.get(plan.clientId) ?? 0) + classes);
  }
  return left;
};
