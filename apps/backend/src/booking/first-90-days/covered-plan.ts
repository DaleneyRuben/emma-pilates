import type { Prisma, PrismaClient } from '../../generated/prisma/client';

/** A plan voided before its first day never covered her: it ends before it starts. */
export const coveredPlan = (
  prisma: Pick<PrismaClient, 'subscription'>,
): Prisma.SubscriptionWhereInput => ({
  NOT: {
    endedByVoid: true,
    endsOn: { lt: prisma.subscription.fields.startsOn },
  },
});
