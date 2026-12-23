import type { NewNotification } from '../../../notifications/prisma-notification-store';
import {
  addCivilDays,
  boliviaDate,
  boliviaInstant,
} from '../../../time/bolivia-time';

const minuteMilliseconds = 60 * 1_000;
const leadMilliseconds = 4 * 60 * minuteMilliseconds;
const morningMinute = 9 * 60;
const eveningMinute = 20 * 60;
const nightMinute = 21 * 60;
// The job runs every five minutes: closer to the night it could miss it.
const lastEveningMinute = nightMinute - 15;

const minuteOfDay = (instant: Date): number =>
  Math.floor(
    (instant.getTime() - boliviaInstant(boliviaDate(instant), 0).getTime()) /
      minuteMilliseconds,
  );

/** Nobody is reminded of a purchase between 21:00 and 09:00. */
export const isNight = (instant: Date): boolean => {
  const minute = minuteOfDay(instant);
  return minute < morningMinute || minute >= nightMinute;
};

// Owner, 2026-12-23: four hours before the deadline; when that is at night,
// at 20:00 the evening before.
export const purchaseReminderDueAt = (expiresAt: Date): Date => {
  const due = new Date(expiresAt.getTime() - leadMilliseconds);
  if (!isNight(due) && minuteOfDay(due) < lastEveningMinute) return due;
  const evening =
    minuteOfDay(due) < morningMinute
      ? addCivilDays(boliviaDate(due), -1)
      : boliviaDate(due);
  return boliviaInstant(evening, eveningMinute);
};

const clock = (instant: Date): string => {
  const minute = minuteOfDay(instant);
  const two = (value: number) => String(value).padStart(2, '0');
  return `${two(Math.floor(minute / 60))}:${two(minute % 60)}`;
};

export const purchaseReminderKey = (purchaseIntentId: string): string =>
  `purchase-unfinished:${purchaseIntentId}`;

// It never says that she paid: nobody has seen a receipt yet.
export const purchaseReminderNotice = (facts: {
  accountId: string;
  purchaseIntentId: string;
  expiresAt: Date;
  occurredAt: Date;
}): NewNotification => {
  const today =
    boliviaDate(facts.occurredAt).getTime() ===
    boliviaDate(facts.expiresAt).getTime();
  return {
    accountId: facts.accountId,
    category: 'reminder',
    type: 'purchase_unfinished',
    businessEventKey: purchaseReminderKey(facts.purchaseIntentId),
    title: 'Te falta un paso',
    message: `Si ya pagaste, envía tu comprobante ${
      today ? 'antes de las' : 'hasta mañana a las'
    } ${clock(facts.expiresAt)}.`,
    // Installed 1.6.0 apps do not know this type and follow the destination:
    // choosing the Plan again takes her back to the same purchase.
    destination: { type: 'plans', id: facts.purchaseIntentId },
    occurredAt: facts.occurredAt,
  };
};
