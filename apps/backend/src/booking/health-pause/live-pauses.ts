import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import type { CivilRange } from '../studio-closures/closed-days';
import { joinPauses } from './join-pauses';
import { addCivilDays } from '../../time/bolivia-time';

/** Every pause of hers, Freezes and health pauses alike, the first one first. */
const readJoinedPauses = async (
  reader: Pick<Prisma.TransactionClient, 'freeze' | 'healthPause'>,
  clientId: string,
): Promise<CivilRange[]> => {
  const where = { clientId, deletedAt: null };
  const select = { startsOn: true, endsOn: true } as const;
  const [freezes, pauses] = await Promise.all([
    reader.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    }),
    reader.healthPause.findMany({ where, select }),
  ]);
  return joinPauses([...freezes, ...pauses]);
};

const holds = ({ startsOn, endsOn }: CivilRange, day: Date): boolean =>
  startsOn <= day && day <= endsOn;

/** The whole pause a day of hers is in. */
export const readWholePause = async (
  reader: Pick<Prisma.TransactionClient, 'freeze' | 'healthPause'>,
  clientId: string,
  day: Date,
): Promise<CivilRange | null> =>
  (await readJoinedPauses(reader, clientId)).find((pause) =>
    holds(pause, day),
  ) ?? null;

/**
 * The paused days ahead of her that Mi plan's one pause does not say: no class
 * can be booked on them either. That one goes from `shownDay` to the end of
 * the whole pause it is in, so what is left of it is what comes before.
 */
export const readOtherPauses = async (
  reader: Pick<Prisma.TransactionClient, 'freeze' | 'healthPause'>,
  input: { clientId: string; today: Date; shownDay: Date | null },
): Promise<CivilRange[]> => {
  const { shownDay } = input;
  const pauses = await readJoinedPauses(reader, input.clientId);
  return pauses
    .map((pause) =>
      shownDay !== null && holds(pause, shownDay)
        ? { startsOn: pause.startsOn, endsOn: addCivilDays(shownDay, -1) }
        : pause,
    )
    .filter(
      ({ startsOn, endsOn }) => startsOn <= endsOn && endsOn >= input.today,
    );
};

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

export type PlanPause = {
  startsOn: Date;
  endsOn: Date;
  /** Today is one of its days; otherwise it has not started. */
  running: boolean;
};

/**
 * The pause each Client's plan is in, or the next one it has, by a Freeze or
 * a health pause alike: nobody who reads this learns which.
 */
export const readPlanPauses = async (
  reader: Pick<Prisma.TransactionClient, '$queryRaw'>,
  clientIds: readonly string[],
  today: Date,
): Promise<Map<string, PlanPause>> => {
  if (clientIds.length === 0) return new Map();
  const day = today.toISOString().slice(0, 10);
  const rows = await reader.$queryRaw<
    { clientId: string; startsOn: Date; endsOn: Date }[]
  >`
    SELECT p.client_id AS "clientId",
           p.starts_on AS "startsOn", p.ends_on AS "endsOn"
    FROM (
      SELECT client_id, subscription_id, starts_on, ends_on
      FROM booking.freezes
      WHERE state = 'approved' AND deleted_at IS NULL
      UNION ALL
      SELECT client_id, subscription_id, starts_on, ends_on
      FROM booking.health_pauses
      WHERE deleted_at IS NULL
    ) p
    JOIN booking.subscriptions s ON s.id = p.subscription_id
    WHERE p.client_id = ANY(${[...clientIds]}::uuid[])
      AND p.ends_on >= ${day}::date
      AND NOT s.ended_by_void
    ORDER BY p.client_id, p.starts_on`;
  const pauses = new Map<string, CivilRange[]>();
  for (const { clientId, ...dates } of rows) {
    pauses.set(clientId, [...(pauses.get(clientId) ?? []), dates]);
  }
  return new Map(
    [...pauses].map(([clientId, own]) => {
      const [first] = joinPauses(own);
      return [clientId, { ...first, running: first.startsOn <= today }];
    }),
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

const byClient = (
  rows: readonly { clientId: string; startsOn: Date; endsOn: Date }[],
): Map<string, { startsOn: Date; endsOn: Date }[]> => {
  const pauses = new Map<string, { startsOn: Date; endsOn: Date }[]>();
  for (const { clientId, ...dates } of rows) {
    pauses.set(clientId, [...(pauses.get(clientId) ?? []), dates]);
  }
  return pauses;
};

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
  return byClient(rows);
};

/** Every approved Freeze of each Client, oldest first. */
export const readApprovedFreezes = async (
  reader: Pick<Prisma.TransactionClient, 'freeze'>,
  clientIds: readonly string[],
): Promise<Map<string, { startsOn: Date; endsOn: Date }[]>> =>
  byClient(
    await reader.freeze.findMany({
      where: {
        clientId: { in: [...clientIds] },
        state: FreezeState.APPROVED,
        deletedAt: null,
      },
      orderBy: { startsOn: 'asc' },
      select: { clientId: true, startsOn: true, endsOn: true },
    }),
  );
