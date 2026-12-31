import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';
import { clockOf } from '../../time/list-moment';

const hourMilliseconds = 60 * 60 * 1_000;
const morning = 8 * 60;
const evening = 20 * 60;
const night = 21 * 60;

const isNight = (instant: Date): boolean => {
  const today = boliviaDate(instant);
  return (
    instant < boliviaInstant(today, morning) ||
    instant >= boliviaInstant(today, night)
  );
};

/**
 * V07-04 (owner, 2026-12-31): four hours before it lapses; when that falls
 * between 21:00 and 08:00, at 20:00 of the evening before.
 */
export const paymentExpiringNoticeAt = (expiresAt: Date): Date => {
  const before = new Date(expiresAt.getTime() - 4 * hourMilliseconds);
  if (!isNight(before)) return before;
  const today = boliviaDate(before);
  return before < boliviaInstant(today, morning)
    ? boliviaInstant(addCivilDays(today, -1), evening)
    : boliviaInstant(today, evening);
};

/** A receipt sent after that hour is told at once, or in the morning. */
export const expiringNoticeDue = (expiresAt: Date, now: Date): boolean =>
  now >= paymentExpiringNoticeAt(expiresAt) && now < expiresAt && !isNight(now);

/** «hoy a las 16:00», «mañana a las 10:00». */
export const expiryWords = (expiresAt: Date, now: Date): string =>
  `${
    boliviaDate(expiresAt).getTime() === boliviaDate(now).getTime()
      ? 'hoy'
      : 'mañana'
  } a las ${clockOf(expiresAt)}`;
