import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';

type Reader = Pick<Prisma.TransactionClient, 'freeze' | 'healthPause'>;

const covering = (clientIds: readonly string[], day: Date) => ({
  clientId: { in: [...clientIds] },
  deletedAt: null,
  startsOn: { lte: day },
  endsOn: { gte: day },
});

/** The Clients a health pause covers that day. */
export const clientsInHealthPause = async (
  reader: Pick<Prisma.TransactionClient, 'healthPause'>,
  clientIds: readonly string[],
  day: Date,
): Promise<Set<string>> => {
  const rows = await reader.healthPause.findMany({
    where: covering(clientIds, day),
    select: { clientId: true },
  });
  return new Set(rows.map((row) => row.clientId));
};

/**
 * The last paused day of each Client whose plan is paused that day, by a
 * Freeze or a health pause alike: nobody who reads this learns which.
 */
export const pausedUntil = async (
  reader: Reader,
  clientIds: readonly string[],
  day: Date,
): Promise<Map<string, Date>> => {
  const where = covering(clientIds, day);
  const select = { clientId: true, endsOn: true } as const;
  const [freezes, pauses] = await Promise.all([
    reader.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    }),
    reader.healthPause.findMany({ where, select }),
  ]);
  return new Map(
    [...freezes, ...pauses].map((row) => [row.clientId, row.endsOn]),
  );
};

/** The pause a plan is in, or the next one it has. */
export const readLiveHealthPause = (
  reader: Pick<Prisma.TransactionClient, 'healthPause'>,
  input: { subscriptionId: string; today: Date },
) =>
  reader.healthPause.findFirst({
    where: {
      client: { subscriptions: { some: { id: input.subscriptionId } } },
      deletedAt: null,
      endsOn: { gte: input.today },
    },
    orderBy: { startsOn: 'asc' },
    select: { id: true, startsOn: true, endsOn: true },
  });

/** Every health pause of each Client, oldest first. */
export const readHealthPauses = async (
  reader: Pick<Prisma.TransactionClient, 'healthPause'>,
  clientIds: readonly string[],
): Promise<Map<string, { startsOn: Date; endsOn: Date }[]>> => {
  const rows = await reader.healthPause.findMany({
    where: { clientId: { in: [...clientIds] }, deletedAt: null },
    orderBy: { startsOn: 'asc' },
    select: { clientId: true, startsOn: true, endsOn: true },
  });
  const pauses = new Map<string, { startsOn: Date; endsOn: Date }[]>();
  for (const { clientId, ...dates } of rows) {
    pauses.set(clientId, [...(pauses.get(clientId) ?? []), dates]);
  }
  return pauses;
};
