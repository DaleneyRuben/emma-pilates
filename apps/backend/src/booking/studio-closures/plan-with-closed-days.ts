import type { Prisma } from '../../generated/prisma/client';
import {
  daysOf,
  endAfterOpenDays,
  openDaysIn,
  noClosedDays,
  type CivilRange,
} from './closed-days';

export type ClosedDaysOfPlan = {
  endsOn: Date;
  /** What each closure gave it: a day two of them closed counts once. */
  moves: { studioClosureId: string; days: number }[];
};

/**
 * The end of a Plan about to be created, with the closed days left from its
 * start: one bought once the closure is announced, or during it, gains them
 * like the ones that were running (owner, 2026-12-23).
 */
export const withClosedDays = async (
  transaction: Pick<Prisma.TransactionClient, 'studioClosure'>,
  term: CivilRange,
): Promise<ClosedDaysOfPlan> => {
  const closures = await transaction.studioClosure.findMany({
    where: { addsDays: true, endsOn: { gte: term.startsOn } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true, startsOn: true, endsOn: true },
  });
  const endsOn = endAfterOpenDays(
    term.startsOn,
    openDaysIn(term, noClosedDays),
    new Set(closures.flatMap(daysOf)),
  );
  const covered = new Set(daysOf({ startsOn: term.startsOn, endsOn }));
  const given = new Set<number>();
  const moves = closures.map((closure) => {
    const own = daysOf(closure).filter(
      (day) => covered.has(day) && !given.has(day),
    );
    for (const day of own) given.add(day);
    return { studioClosureId: closure.id, days: own.length };
  });
  return { endsOn, moves: moves.filter(({ days }) => days > 0) };
};
