import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import {
  daysOf,
  endAfterOpenDays,
  openDaysIn,
  type CivilRange,
  type ClosedDays,
} from '../studio-closures/closed-days';

type Reader = Pick<Prisma.TransactionClient, 'healthPause' | 'freeze'>;

// Days the studio closed or that a pause of the Plan covers.
const readDaysOff = async (
  reader: Reader,
  subscriptionId: string,
  closed: ClosedDays,
): Promise<ClosedDays> => {
  const where = { subscriptionId, deletedAt: null };
  const select = { startsOn: true, endsOn: true } as const;
  const pauses = [
    ...(await reader.healthPause.findMany({ where, select })),
    ...(await reader.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    })),
  ];
  return new Set([...closed, ...pauses.flatMap(daysOf)]);
};

/**
 * The days of a Plan she can book: neither closed nor paused. A pause and a
 * closure move its end and never this number, so it says what she paid for
 * whatever changes while the Plan is cut short.
 */
export const usableDaysIn = async (
  reader: Reader,
  plan: CivilRange & { id: string },
  closed: ClosedDays,
): Promise<number> =>
  openDaysIn(plan, await readDaysOff(reader, plan.id, closed));

/** The end that leaves the Plan that many days she can book. */
export const endAfterUsableDays = async (
  reader: Reader,
  plan: { id: string; startsOn: Date },
  days: number,
  closed: ClosedDays,
): Promise<Date> => {
  const daysOff = await readDaysOff(reader, plan.id, closed);
  const endsOn = endAfterOpenDays(plan.startsOn, days, daysOff);
  // An end before the start is only a void's (ADR-0012).
  return endsOn < plan.startsOn ? plan.startsOn : endsOn;
};
