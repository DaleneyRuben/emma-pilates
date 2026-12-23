import { addCivilDays } from '../../time/bolivia-time';

/**
 * The days the studio closed and gave back, as the instants of their civil
 * dates. A Plan never spends one, so every length of a Plan is counted in the
 * other days, its open ones. A closed day therefore counts once, whatever
 * else covers it: another closure, a health pause or a Freeze.
 */
export type ClosedDays = ReadonlySet<number>;

export type CivilRange = { startsOn: Date; endsOn: Date };

export const noClosedDays: ClosedDays = new Set();

export const daysOf = (range: CivilRange): number[] => {
  const days: number[] = [];
  for (
    let day = range.startsOn;
    day <= range.endsOn;
    day = addCivilDays(day, 1)
  )
    days.push(day.getTime());
  return days;
};

export const isClosed = (closed: ClosedDays, day: Date): boolean =>
  closed.has(day.getTime());

/** Open days from the first to the last, both included. */
export const openDaysIn = (range: CivilRange, closed: ClosedDays): number =>
  daysOf(range).filter((day) => !closed.has(day)).length;

/**
 * The end of a Plan that many open days later, or earlier. It never rests on
 * a closed day, which would be one she cannot use.
 */
export const addOpenDays = (
  endsOn: Date,
  days: number,
  closed: ClosedDays,
): Date => {
  if (closed.size === 0) return addCivilDays(endsOn, days);
  let end = endsOn;
  for (let left = days; left > 0;) {
    end = addCivilDays(end, 1);
    if (!isClosed(closed, end)) left -= 1;
  }
  for (let left = -days; left > 0;) {
    if (!isClosed(closed, end)) left -= 1;
    end = addCivilDays(end, -1);
    while (left === 0 && isClosed(closed, end)) end = addCivilDays(end, -1);
  }
  return end;
};

/**
 * The start of a Plan that many open days later, or earlier. Counted from the
 * first day she can use, so coming back undoes going.
 */
export const addOpenDaysToStart = (
  startsOn: Date,
  days: number,
  closed: ClosedDays,
): Date => {
  if (closed.size === 0 || days === 0) return addCivilDays(startsOn, days);
  const step = days < 0 ? -1 : 1;
  let start = startsOn;
  while (isClosed(closed, start)) start = addCivilDays(start, 1);
  for (let left = Math.abs(days); left > 0;) {
    start = addCivilDays(start, step);
    if (!isClosed(closed, start)) left -= 1;
  }
  return start;
};

/** The last day of a Plan of that many open days that starts that day. */
export const endAfterOpenDays = (
  startsOn: Date,
  days: number,
  closed: ClosedDays,
): Date => addOpenDays(addCivilDays(startsOn, -1), days, closed);
