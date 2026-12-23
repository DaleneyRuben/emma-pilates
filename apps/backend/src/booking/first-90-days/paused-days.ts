import { addCivilDays } from '../../time/bolivia-time';

export type PausedDates = { startsOn: Date; endsOn: Date };

const dayMilliseconds = 24 * 60 * 60 * 1_000;

const latest = (one: Date, other: Date): Date => (one > other ? one : other);
const earliest = (one: Date, other: Date): Date => (one < other ? one : other);

/** Days between two civil days, both counted, that a health pause covered. */
export const pausedDaysBetween = (
  from: Date,
  until: Date,
  pauses: readonly PausedDates[],
): number =>
  pauses.reduce((total, pause) => {
    const start = latest(from, pause.startsOn);
    const end = earliest(until, pause.endsOn);
    return end < start
      ? total
      : total + (end.getTime() - start.getTime()) / dayMilliseconds + 1;
  }, 0);

export const isPausedOn = (
  day: Date,
  pauses: readonly PausedDates[],
): boolean =>
  pauses.some((pause) => pause.startsOn <= day && day <= pause.endsOn);

/**
 * The day her first 90 days count from. Days paused do not count, so the
 * clock starts that many days later (owner's case 24).
 */
export const withoutPausedDays = (
  since: Date,
  today: Date,
  pauses: readonly PausedDates[],
): Date => addCivilDays(since, pausedDaysBetween(since, today, pauses));

/**
 * How long a window of so many days of hers lasts on the calendar, once the
 * days it was paused are left out.
 */
export const windowDays = (
  startsOn: Date,
  days: number,
  pauses: readonly PausedDates[],
): number => {
  let length = days;
  for (;;) {
    const paused = pausedDaysBetween(
      startsOn,
      addCivilDays(startsOn, length - 1),
      pauses,
    );
    if (days + paused === length) return length;
    length = days + paused;
  }
};
