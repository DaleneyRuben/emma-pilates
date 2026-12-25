import type { Prisma } from '../../generated/prisma/client';
import { joinPauses } from './join-pauses';
import { pauseCarriedAction } from './absorbed-days';

type Transaction = Prisma.TransactionClient;

/** The row a renewal wrote, and the one it came from. */
export type Split = readonly [string, string];

export const readSplits = async (
  reader: Pick<Transaction, 'auditRecord'>,
  pauseIds: readonly string[],
): Promise<Split[]> => {
  const splits = await reader.auditRecord.findMany({
    where: {
      actionCode: pauseCarriedAction,
      targetId: { in: [...pauseIds] },
    },
    select: { targetId: true, metadata: true },
  });
  return splits.flatMap(({ targetId, metadata }): Split[] => {
    const { splitFrom } = metadata as { splitFrom: string | null };
    return targetId === null || splitFrom === null
      ? []
      : [[targetId, splitFrom]];
  });
};

/** The row and every other that came from the same pause. */
export const familyOf = (id: string, splits: readonly Split[]): Set<string> => {
  const found = new Set([id]);
  let size: number;
  do {
    size = found.size;
    for (const pair of splits) {
      if (pair.some((one) => found.has(one))) {
        pair.forEach((one) => found.add(one));
      }
    }
  } while (found.size > size);
  return found;
};

/**
 * A renewal that begins inside a pause splits it, and both halves keep the
 * note (booking ADR-0005): every row that came from the same pause.
 */
export const withItsHalves = async (
  transaction: Transaction,
  pause: { id: string; clientId: string },
): Promise<string[]> => {
  const all = await transaction.healthPause.findMany({
    where: { clientId: pause.clientId },
    select: { id: true },
  });
  const splits = await readSplits(
    transaction,
    all.map(({ id }) => id),
  );
  return [...familyOf(pause.id, splits)];
};

/**
 * The live rows that are one pause to her, first to last: the halves that
 * still follow one another.
 */
export const liveHalves = async (
  transaction: Transaction,
  pause: { id: string; clientId: string; startsOn: Date },
): Promise<{ id: string; startsOn: Date; endsOn: Date }[]> => {
  const rows = await transaction.healthPause.findMany({
    where: {
      id: { in: await withItsHalves(transaction, pause) },
      deletedAt: null,
    },
    orderBy: { startsOn: 'asc' },
    select: { id: true, startsOn: true, endsOn: true },
  });
  const whole = joinPauses(rows).find(
    ({ startsOn, endsOn }) =>
      startsOn <= pause.startsOn && pause.startsOn <= endsOn,
  );
  return rows.filter(
    ({ startsOn }) =>
      whole !== undefined &&
      whole.startsOn <= startsOn &&
      startsOn <= whole.endsOn,
  );
};
