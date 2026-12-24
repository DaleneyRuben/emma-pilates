import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';

const classReminders = ['class_reminder_day', 'class_reminder_hour'];

export const isClassReminder = (type: string): boolean =>
  classReminders.includes(type);

/**
 * When an entry's words stop being true on a locked phone; null for one that
 * keeps. 11C: a class reminder says «mañana» or the time alone, so a phone
 * that was off must not show it once that day ends or the class starts.
 */
export const pushExpiry = (entry: {
  type: string;
  createdAt: Date;
  classStartsAt: Date | null;
}): Date | null => {
  if (!isClassReminder(entry.type)) return null;
  const midnight = boliviaInstant(
    addCivilDays(boliviaDate(entry.createdAt), 1),
    0,
  );
  return entry.classStartsAt !== null && entry.classStartsAt < midnight
    ? entry.classStartsAt
    : midnight;
};
