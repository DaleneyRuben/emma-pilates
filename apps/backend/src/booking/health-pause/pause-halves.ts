import type { Prisma } from '../../generated/prisma/client';
import { joinPauses } from './live-pauses';
import { pauseCarriedAction } from './absorbed-days';

type Transaction = Prisma.TransactionClient;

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
  const splits = await transaction.auditRecord.findMany({
    where: {
      actionCode: pauseCarriedAction,
      targetId: { in: all.map(({ id }) => id) },
    },
    select: { targetId: true, metadata: true },
  });
  const pairs = splits.flatMap(({ targetId, metadata }) => {
    const { splitFrom } = metadata as { splitFrom: string | null };
    return targetId === null || splitFrom === null
      ? []
      : [[targetId, splitFrom]];
  });
  const found = new Set([pause.id]);
  let size: number;
  do {
    size = found.size;
    for (const pair of pairs) {
      if (pair.some((id) => found.has(id))) pair.forEach((id) => found.add(id));
    }
  } while (found.size > size);
  return [...found];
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
