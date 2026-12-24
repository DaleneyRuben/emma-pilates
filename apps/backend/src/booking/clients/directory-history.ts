import {
  PaymentKind,
  PaymentState,
  type PrismaClient,
} from '../../generated/prisma/client';

export type LastPlan = { name: string; endsOn: Date };

/** The plan of each Client that ends last: the row of one that has none. */
export const readLastPlans = async (
  prisma: PrismaClient,
  clientIds: readonly string[],
): Promise<ReadonlyMap<string, LastPlan>> => {
  const plans = await prisma.subscription.findMany({
    where: { clientId: { in: [...clientIds] } },
    distinct: ['clientId'],
    orderBy: [
      { clientId: 'asc' },
      { endsOn: 'desc' },
      { startsOn: 'desc' },
      { id: 'asc' },
    ],
    select: { clientId: true, planNameSnapshot: true, endsOn: true },
  });
  return new Map(
    plans.map((plan) => [
      plan.clientId,
      { name: plan.planNameSnapshot, endsOn: plan.endsOn },
    ]),
  );
};

/** Who bought an Evaluation: its sale is confirmed and not voided. */
export const readEvaluationBuyers = async (
  prisma: PrismaClient,
  clientIds: readonly string[],
): Promise<ReadonlySet<string>> => {
  const sales = await prisma.payment.findMany({
    where: {
      clientId: { in: [...clientIds] },
      kind: PaymentKind.EVALUATION,
      state: PaymentState.CONFIRMED,
    },
    distinct: ['clientId'],
    select: { clientId: true },
  });
  return new Set(sales.map((sale) => sale.clientId));
};
