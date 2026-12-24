import { boliviaDate } from './bolivia-time';

const weekdays = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const months = [
  'ene',
  'feb',
  'mar',
  'abr',
  'may',
  'jun',
  'jul',
  'ago',
  'sep',
  'oct',
  'nov',
  'dic',
];

/** «18:00», in Bolivia. */
export const clockOf = (instant: Date): string =>
  new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/La_Paz',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).format(instant);

/** «2 nov»: a civil date (UTC midnight), day and short month. */
export const civilDayMonth = (day: Date): string =>
  `${day.getUTCDate()} ${months[day.getUTCMonth()]}`;

/** «del 25 al 29 sep», «del 28 sep al 5 oct»: the month once when it is one. */
export const civilSpan = (startsOn: Date, endsOn: Date): string => {
  const sameMonth =
    startsOn.getUTCMonth() === endsOn.getUTCMonth() &&
    startsOn.getUTCFullYear() === endsOn.getUTCFullYear();
  const from = sameMonth ? startsOn.getUTCDate() : civilDayMonth(startsOn);
  return `del ${from} al ${civilDayMonth(endsOn)}`;
};

/** «lun 2 nov»: a civil date (UTC midnight) in the list format (FIX-090). */
export const civilListDate = (day: Date): string =>
  `${weekdays[day.getUTCDay()]} ${day.getUTCDate()} ${months[day.getUTCMonth()]}`;

/** «jue 26 nov, 18:00»: a Session's start in staff notifications. */
export const listMoment = (instant: Date): string =>
  `${civilListDate(boliviaDate(instant))}, ${clockOf(instant)}`;
