import {
  lateCancellationCost,
  type BookedClassHolder,
} from '../sessions/class-notices';
import { isInsideCancellationWindow } from '../studio-settings/studio-settings';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../time/bolivia-time';
import { clockOf } from '../../time/list-moment';
import type { NewNotification } from '../../notifications/prisma-notification-store';

export type ClassReminderKind = 'day' | 'hour';

const minuteMilliseconds = 60 * 1_000;
const dayLeadMilliseconds = 24 * 60 * minuteMilliseconds;
const secondLeadMilliseconds = 3 * 60 * minuteMilliseconds;
/** Three hours before a class earlier than this is too early to sound. */
const earlyClassMinute = 10 * 60;
const eveningMinute = 20 * 60;

export type ReminderTiming = {
  startsAt: Date;
  createdAt: Date;
  /** The minimum check is done: the class goes ahead. */
  minimumChecked: boolean;
};

export type ClassReminderBooking = ReminderTiming & {
  bookingId: string;
  accountId: string;
  classTypeName: string;
  /** The first class she booked and was not marked absent from. */
  isFirstClass: boolean;
  holder: BookedClassHolder;
};

// Idea 3 (owner, 2026-12-23): the second reminder comes in time to cancel,
// three hours before the class; for one before 10:00, at 20:00 of the evening
// before, and no later than that evening.
const secondReminderWindow = (startsAt: Date): { from: Date; until: Date } => {
  const day = boliviaDate(startsAt);
  return startsAt < boliviaInstant(day, earlyClassMinute)
    ? {
        from: boliviaInstant(addCivilDays(day, -1), eveningMinute),
        until: boliviaInstant(day, 0),
      }
    : {
        from: new Date(startsAt.getTime() - secondLeadMilliseconds),
        until: startsAt,
      };
};

/**
 * The day reminder covers from 24 hours before until the second one is due,
 * and only a Booking made before that window, so a late booking never hears
 * "mañana". Whoever books once the second one is due does not get it either.
 * From the minimum check on, it waits until that check has kept the class.
 */
export const dueClassReminder = (
  booking: ReminderTiming,
  now: Date,
  minimumCheckLeadMinutes: number,
): ClassReminderKind | null => {
  const second = secondReminderWindow(booking.startsAt);
  if (now >= second.from) {
    const checkPending =
      !booking.minimumChecked &&
      now.getTime() >=
        booking.startsAt.getTime() -
          minimumCheckLeadMinutes * minuteMilliseconds;
    return now < second.until &&
      booking.createdAt < second.from &&
      !checkPending
      ? 'hour'
      : null;
  }
  const dayDue = new Date(booking.startsAt.getTime() - dayLeadMilliseconds);
  return now >= dayDue && booking.createdAt < dayDue ? 'day' : null;
};

type ReminderFacts = ClassReminderBooking & {
  kind: ClassReminderKind;
  occurredAt: Date;
  cancellationWindowMinutes: number;
};

const secondReminderMessage = (facts: ReminderFacts): string => {
  const { startsAt, occurredAt, cancellationWindowMinutes, holder } = facts;
  if (
    isInsideCancellationWindow(startsAt, occurredAt, cancellationWindowMinutes)
  ) {
    return lateCancellationCost(holder);
  }
  const limit = new Date(
    startsAt.getTime() - cancellationWindowMinutes * minuteMilliseconds,
  );
  const kept = holder === 'guest_pass' ? 'tu clase de invitada' : 'la clase';
  return `Puedes cancelar sin perder ${kept} hasta las ${clockOf(limit)}.`;
};

const classReminderCopy = (
  facts: ReminderFacts,
): { title: string; message: string } => {
  const isTomorrow =
    addCivilDays(boliviaDate(facts.occurredAt), 1).getTime() ===
    boliviaDate(facts.startsAt).getTime();
  const day = isTomorrow ? 'Mañana' : 'Hoy';
  const time = clockOf(facts.startsAt);
  if (facts.kind === 'hour') {
    return {
      title: `${day}: ${facts.classTypeName} a las ${time}`,
      message: secondReminderMessage(facts),
    };
  }
  // Idea 5 (owner, 2026-12-23): what to bring, while she packs her bag.
  if (facts.isFirstClass && isTomorrow) {
    return {
      title: `Mañana es tu primera clase: ${time}`,
      message: 'Trae medias antideslizantes y llega 5 a 10 minutos antes.',
    };
  }
  return {
    title: 'Recordatorio',
    message: `${day} tienes ${facts.classTypeName} a las ${time}.`,
  };
};

export const classReminderNotice = (facts: ReminderFacts): NewNotification => ({
  accountId: facts.accountId,
  category: 'reminder',
  type: facts.kind === 'day' ? 'class_reminder_day' : 'class_reminder_hour',
  businessEventKey: `class-reminder-${facts.kind}:${facts.bookingId}`,
  ...classReminderCopy(facts),
  destination: { type: 'booking', id: facts.bookingId },
  occurredAt: facts.occurredAt,
});
