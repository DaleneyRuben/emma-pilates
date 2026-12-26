import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { elapsedCivilDays } from './first-90-days-milestones';

export const contactAlertReasons = [
  'no_booking_7_days',
  'fewer_than_2_classes_by_day_15',
  'fewer_than_4_classes_in_first_30_days',
  'plan_ends_within_5_days',
  'plan_expired_not_renewed',
] as const;

export type ContactAlertReason = (typeof contactAlertReasons)[number];

export const firstNinetyDaysWindow = 90;

export const isWithinFirstNinetyDays = (
  startsOn: Date,
  today: Date,
): boolean => {
  const elapsed = elapsedCivilDays(startsOn, today);
  return elapsed >= 0 && elapsed <= firstNinetyDaysWindow;
};

// Seven days since her last class, whenever she booked it: classes are booked
// days ahead. It holds after her first 90 days too, while she has a plan
// (owner, 2026-12-23).
export const shouldOpenNoBooking7Days = (input: {
  startsOn: Date;
  today: Date;
  lastClassOn: Date | null;
  /** The first day of the plans that cover her today without a gap. */
  coveredSince: Date | null;
  hasUpcomingBooking: boolean;
}): boolean => {
  if (input.hasUpcomingBooking) return false;
  if (isWithinFirstNinetyDays(input.startsOn, input.today)) {
    const since = input.lastClassOn ?? input.startsOn;
    return elapsedCivilDays(since, input.today) >= 7;
  }
  if (input.coveredSince === null) return false;
  const since =
    input.lastClassOn !== null && input.lastClassOn > input.coveredSince
      ? input.lastClassOn
      : input.coveredSince;
  return elapsedCivilDays(since, input.today) >= 7;
};

export const shouldOpenFewerThan2ByDay15 = (input: {
  startsOn: Date;
  today: Date;
  bookedClassCount: number;
}): boolean =>
  isWithinFirstNinetyDays(input.startsOn, input.today) &&
  elapsedCivilDays(input.startsOn, input.today) >= 15 &&
  input.bookedClassCount < 2;

export const shouldOpenFewerThan4InFirst30Days = (input: {
  startsOn: Date;
  today: Date;
  bookedClassCount: number;
}): boolean =>
  isWithinFirstNinetyDays(input.startsOn, input.today) &&
  elapsedCivilDays(input.startsOn, input.today) >= 30 &&
  input.bookedClassCount < 4;

export const shouldReopenNoBooking7Days = (input: {
  conditionsHold: boolean;
  openUncontacted: boolean;
  lastContactedAt: Date | null;
  lastBookedAt: Date | null;
}): boolean => {
  if (!input.conditionsHold || input.openUncontacted) return false;
  if (input.lastContactedAt === null) return true;
  return (
    input.lastBookedAt !== null &&
    input.lastBookedAt.getTime() > input.lastContactedAt.getTime()
  );
};

// A class counts for a milestone only when it starts inside that many civil
// days of the first Plan, on the La Paz calendar, not whenever in her life
// she booked it.
export const classesInsideFirstDays = (
  startsOn: Date,
  days: number,
  startsAt: readonly Date[],
): number => {
  const until = addCivilDays(startsOn, days).getTime();
  return startsAt.filter((instant) => {
    const day = boliviaDate(instant).getTime();
    return day >= startsOn.getTime() && day < until;
  }).length;
};

export const hasBookedSince = (
  openedAt: Date,
  bookedAt: readonly Date[],
): boolean =>
  bookedAt.some((createdAt) => createdAt.getTime() > openedAt.getTime());
