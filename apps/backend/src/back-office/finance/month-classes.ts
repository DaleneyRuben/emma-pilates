import { monthPeriod, type PayPeriod } from '../payroll/pay-period';

// The classes a month counts for the break-even: the published week as a full
// month, so a month that opens on the 20th or has a holiday keeps the same
// goal. This function is the only place that decides where they come from.

// The business plan's week, until the studio publishes its schedule.
const planClassesPerWeek = 33;
// A month is four weeks plus the leftover days: 33 a week are the plan's 143.
const weeksInAMonth = 4.33;

const dayMilliseconds = 24 * 60 * 60 * 1_000;

export type WeeklyClass = {
  effectiveFrom: Date;
  // Exclusive, as Sessions are published (ADR-0059).
  effectiveUntil: Date | null;
  pausedFrom: Date | null;
  pausedUntil: Date | null;
};

// A pause with an end is a few days off a full month; one without an end
// takes the class out of the week.
const givenOn = (weekly: WeeklyClass, day: Date): boolean =>
  weekly.effectiveFrom <= day &&
  (weekly.effectiveUntil === null || day < weekly.effectiveUntil) &&
  !(
    weekly.pausedFrom !== null &&
    weekly.pausedUntil === null &&
    weekly.pausedFrom <= day
  );

/**
 * The published week the month ends with, or the first one published for a
 * later month; empty while nothing is published. `until` is the first civil
 * day after the month.
 */
export const weekOf = <T extends WeeklyClass>(
  schedule: T[],
  month: { until: Date },
): T[] => {
  const lastDay = new Date(month.until.getTime() - dayMilliseconds);
  const current = schedule.filter((weekly) => givenOn(weekly, lastDay));
  if (current.length > 0) return current;
  // The end of the first later month that has classes.
  const monthEnds = schedule
    .filter(({ effectiveFrom }) => effectiveFrom > lastDay)
    .map(({ effectiveFrom }) => monthPeriod(effectiveFrom).until)
    .sort((left, right) => left.getTime() - right.getTime());
  for (const until of monthEnds) {
    const end = new Date(until.getTime() - dayMilliseconds);
    const week = schedule.filter((weekly) => givenOn(weekly, end));
    if (week.length > 0) return week;
  }
  return [];
};

export const monthClasses = (
  schedule: WeeklyClass[],
  month: { until: Date },
): number =>
  Math.round(
    (weekOf(schedule, month).length || planClassesPerWeek) * weeksInAMonth,
  );

export type TrainerDay = {
  day: Date;
  /** The part of the day's classes each Trainer gives; they add up to 1. */
  shares: { staffMemberId: string; share: number }[];
};

/**
 * Who gives the classes, day by day, so a Trainer who took over in the middle
 * of the month is not expected for the days before. A day without a schedule
 * takes the month's week; empty while nothing is published.
 */
export const trainerDays = (
  schedule: (WeeklyClass & { trainerStaffMemberId: string })[],
  month: PayPeriod,
): TrainerDay[] => {
  const monthWeek = weekOf(schedule, month);
  if (monthWeek.length === 0) return [];
  const days: TrainerDay[] = [];
  for (
    let day = month.from;
    day < month.until;
    day = new Date(day.getTime() + dayMilliseconds)
  ) {
    const ofDay = schedule.filter((weekly) => givenOn(weekly, day));
    const week = ofDay.length > 0 ? ofDay : monthWeek;
    const classes = new Map<string, number>();
    for (const { trainerStaffMemberId: id } of week) {
      classes.set(id, (classes.get(id) ?? 0) + 1);
    }
    days.push({
      day,
      shares: [...classes].map(([staffMemberId, count]) => ({
        staffMemberId,
        share: count / week.length,
      })),
    });
  }
  return days;
};
