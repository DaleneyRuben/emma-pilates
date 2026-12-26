import type { PrismaClient } from '../../generated/prisma/client';
import { coveredSince } from './covered-since';
import { realPlanWhere } from './prisma-plan-contact-alerts';

/** Those with a real Plan today, and since when without a gap. */
export const readCoveredSince = async (
  prisma: PrismaClient,
  clientIds: readonly string[],
  today: Date,
): Promise<ReadonlyMap<string, Date>> => {
  const rows = await prisma.subscription.findMany({
    where: { ...realPlanWhere, clientId: { in: [...clientIds] } },
    select: { clientId: true, startsOn: true, endsOn: true },
  });
  const plans = new Map<string, { startsOn: Date; endsOn: Date }[]>();
  for (const { clientId, ...dates } of rows) {
    plans.set(clientId, [...(plans.get(clientId) ?? []), dates]);
  }
  return new Map(
    [...plans].flatMap(([clientId, own]) => {
      const since = coveredSince(own, today);
      return since === null ? [] : [[clientId, since]];
    }),
  );
};
