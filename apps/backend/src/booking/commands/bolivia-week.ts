import { addCivilDays, boliviaDate, isoWeekday } from '../../time/bolivia-time';

// Monday–Sunday in America/La_Paz, as Bolivia civil dates at UTC midnight.
export const boliviaWeek = (
  instant: Date,
): { startsOn: Date; endsOn: Date } => {
  const date = boliviaDate(instant);
  const startsOn = addCivilDays(date, 1 - isoWeekday(date));
  return { startsOn, endsOn: addCivilDays(startsOn, 6) };
};
