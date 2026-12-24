import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import type { CivilRange } from '../studio-closures/closed-days';

/**
 * Pauses with no day between them, joined. A renewal that begins inside one
 * leaves it in two rows (booking ADR-0005), and she is away once.
 */
export const joinPauses = (pauses: readonly CivilRange[]): CivilRange[] => {
  const joined: CivilRange[] = [];
  for (const { startsOn, endsOn } of [...pauses].sort(
    (one, other) => one.startsOn.getTime() - other.startsOn.getTime(),
  )) {
    const last = joined.at(-1);
    if (last === undefined || startsOn > addCivilDays(last.endsOn, 1)) {
      joined.push({ startsOn, endsOn });
    } else if (endsOn > last.endsOn) {
      last.endsOn = endsOn;
    }
  }
  return joined;
};

/** The whole pause a day of hers is in, Freezes and health pauses alike. */
export const readWholePause = async (
  reader: Pick<Prisma.TransactionClient, 'freeze' | 'healthPause'>,
  clientId: string,
  day: Date,
): Promise<CivilRange | null> => {
  const where = { clientId, deletedAt: null };
  const select = { startsOn: true, endsOn: true } as const;
  const [freezes, pauses] = await Promise.all([
    reader.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    }),
    reader.healthPause.findMany({ where, select }),
  ]);
  return (
    joinPauses([...freezes, ...pauses]).find(
      (pause) => pause.startsOn <= day && day <= pause.endsOn,
    ) ?? null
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
