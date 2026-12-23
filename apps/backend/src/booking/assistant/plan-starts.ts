import type { PrismaClient } from '../../generated/prisma/client';

/**
 * The day each Client's paid Plan starts while nothing of hers is in force:
 * what the desk search calls «Por empezar». A guest's free class is no Plan.
 */
export const readPlanStarts = async (
  prisma: Pick<PrismaClient, 'subscription'>,
  clientIds: readonly string[],
  today: Date,
): Promise<Map<string, string>> => {
  const rows = await prisma.subscription.findMany({
    where: {
      clientId: { in: [...clientIds] },
      state: 'ACTIVE',
      endedByVoid: false,
      endsOn: { gte: today },
    },
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: {
      clientId: true,
      startsOn: true,
      guestPasses: { where: { deletedAt: null }, select: { id: true } },
    },
  });
  const starts = new Map<string, string>();
  const settled = new Set<string>();
  for (const { clientId, startsOn, guestPasses } of rows) {
    if (settled.has(clientId)) continue;
    settled.add(clientId);
    if (startsOn > today && guestPasses.length === 0) {
      starts.set(clientId, startsOn.toISOString().slice(0, 10));
    }
  }
  return starts;
};
