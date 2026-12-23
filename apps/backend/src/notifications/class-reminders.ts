import type { NewNotification } from './prisma-notification-store';
import { boliviaDate } from '../time/bolivia-time';

export type ClassReminderKind = 'day' | 'hour';

const hourMilliseconds = 60 * 60 * 1_000;
const dayLeadMilliseconds = 24 * hourMilliseconds;
// Idea 3 (owner, 2026-12-23): before the cancellation limit, not after it.
const hourLeadMilliseconds = 3 * hourMilliseconds;

export type ClassReminderBooking = {
  bookingId: string;
  accountId: string;
  classTypeName: string;
  startsAt: Date;
  createdAt: Date;
  /** The first class she booked and was not marked absent from. */
  isFirstClass: boolean;
  /** The minimum check is done: the class goes ahead. */
  minimumChecked: boolean;
};

// The day reminder covers [starts_at − 24 h, starts_at − 3 h) and only a
// Booking made before that window, so a late booking never hears "mañana".
// The hour reminder covers [starts_at − 3 h, starts_at) once the minimum check
// is done: before it the class may still be cancelled at that very time.
export const dueClassReminder = (
  booking: ClassReminderBooking,
  now: Date,
): ClassReminderKind | null => {
  const dayDue = booking.startsAt.getTime() - dayLeadMilliseconds;
  const hourDue = booking.startsAt.getTime() - hourLeadMilliseconds;
  const instant = now.getTime();

  if (instant >= hourDue) {
    return booking.minimumChecked && instant < booking.startsAt.getTime()
      ? 'hour'
      : null;
  }

  return instant >= dayDue && booking.createdAt.getTime() < dayDue
    ? 'day'
    : null;
};

const dayMilliseconds = 24 * 60 * 60 * 1_000;

const classReminderCopy = (
  facts: ClassReminderBooking & { kind: ClassReminderKind; occurredAt: Date },
): { title: string; message: string } => {
  const isTomorrow =
    boliviaDate(facts.occurredAt).getTime() + dayMilliseconds ===
    boliviaDate(facts.startsAt).getTime();
  const time = clockTime(facts.startsAt);
  // Idea 5 (owner, 2026-12-23): what to bring, while she packs her bag.
  if (facts.isFirstClass && facts.kind === 'day' && isTomorrow) {
    return {
      title: `Mañana es tu primera clase: ${time}`,
      message: 'Trae medias antideslizantes y llega 5 a 10 minutos antes.',
    };
  }
  return {
    title: 'Recordatorio',
    message: `${isTomorrow ? 'Mañana' : 'Hoy'} tienes ${facts.classTypeName} a las ${time}.`,
  };
};

const clockTime = (instant: Date): string => {
  const parts = new Intl.DateTimeFormat('es-BO', {
    timeZone: 'America/La_Paz',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(instant);

  const field = (type: string) =>
    parts.find((part) => part.type === type)?.value ?? '';

  return `${field('hour')}:${field('minute')}`;
};

export const classReminderNotice = (
  facts: ClassReminderBooking & {
    kind: ClassReminderKind;
    occurredAt: Date;
  },
): NewNotification => ({
  accountId: facts.accountId,
  category: 'reminder',
  type: facts.kind === 'day' ? 'class_reminder_day' : 'class_reminder_hour',
  businessEventKey: `class-reminder-${facts.kind}:${facts.bookingId}`,
  ...classReminderCopy(facts),
  destination: { type: 'booking', id: facts.bookingId },
  occurredAt: facts.occurredAt,
});
