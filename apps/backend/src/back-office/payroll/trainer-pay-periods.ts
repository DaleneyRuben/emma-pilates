import { boliviaDate } from '../../time/bolivia-time';

// AFT-026 / AFT-027 (follow-ups 339 and 339a, owner 2026-12-17): a Trainer is
// paid daily, weekly (Monday to Sunday), per quincena (1-15 / 16-end of
// month) or monthly, from a day on. Periods are Bolivia civil dates at UTC
// midnight (ADR-0057), [from, until) with the end exclusive.
export type TrainerPeriodKind = 'DAILY' | 'WEEKLY' | 'SEMIMONTHLY' | 'MONTHLY';

// SHORT: the days a change leaves between the period in force when it was
// made and the first start of the new period, paid apart («Pagar aparte»).
export type TrainerPeriod = {
  kind: TrainerPeriodKind | 'SHORT';
  from: Date;
  until: Date;
};

export type TrainerPeriodRow = {
  period: TrainerPeriodKind;
  effectiveFrom: Date;
  createdAt: Date;
};

const dayMilliseconds = 86_400_000;

const utc = (year: number, month: number, date: number) =>
  new Date(Date.UTC(year, month, date));

const addDays = (date: Date, days: number) =>
  new Date(date.getTime() + days * dayMilliseconds);

/** The calendar period of a kind that holds a civil day. */
export const calendarPeriodOf = (
  kind: TrainerPeriodKind,
  day: Date,
): TrainerPeriod => {
  const year = day.getUTCFullYear();
  const month = day.getUTCMonth();
  switch (kind) {
    case 'DAILY':
      return { kind, from: day, until: addDays(day, 1) };
    case 'WEEKLY': {
      const sinceMonday = (day.getUTCDay() + 6) % 7;
      const from = addDays(day, -sinceMonday);
      return { kind, from, until: addDays(from, 7) };
    }
    case 'SEMIMONTHLY':
      return day.getUTCDate() <= 15
        ? { kind, from: utc(year, month, 1), until: utc(year, month, 16) }
        : { kind, from: utc(year, month, 16), until: utc(year, month + 1, 1) };
    case 'MONTHLY':
      return {
        kind,
        from: utc(year, month, 1),
        until: utc(year, month + 1, 1),
      };
  }
};

/** The first start of a kind's period on or after a civil day. */
const firstStartFrom = (kind: TrainerPeriodKind, day: Date): Date => {
  const holding = calendarPeriodOf(kind, day);
  return holding.from.getTime() === day.getTime() ? day : holding.until;
};

const earlier = (a: Date, b: Date) => (a.getTime() <= b.getTime() ? a : b);

const sorted = (rows: TrainerPeriodRow[]) =>
  [...rows].sort(
    (a, b) => a.effectiveFrom.getTime() - b.effectiveFrom.getTime(),
  );

// Her periods that overlap [from, until), whole. Under each row the periods
// follow the calendar from its first day; a later row's change lets the
// period in force when it was made run out, and the days up to the new start
// are one short period.
export const trainerPeriodsBetween = (
  rows: TrainerPeriodRow[],
  from: Date,
  until: Date,
): TrainerPeriod[] => {
  const ordered = sorted(rows);
  const periods: TrainerPeriod[] = [];
  ordered.forEach((row, index) => {
    const next = ordered[index + 1];
    const start = row.effectiveFrom;
    let alignedUntil: Date | null = null;
    if (next !== undefined) {
      // A change recorded before this row began (or once its start was
      // reached) leaves no short period: the row's periods run up to it.
      const madeOn = boliviaDate(next.createdAt);
      alignedUntil =
        madeOn < start || madeOn >= next.effectiveFrom
          ? next.effectiveFrom
          : earlier(
              calendarPeriodOf(row.period, madeOn).until,
              next.effectiveFrom,
            );
    }
    let cursor = start;
    while (
      cursor.getTime() < until.getTime() &&
      (alignedUntil === null || cursor.getTime() < alignedUntil.getTime())
    ) {
      const calendar = calendarPeriodOf(row.period, cursor);
      const periodUntil =
        alignedUntil === null
          ? calendar.until
          : earlier(calendar.until, alignedUntil);
      periods.push({ kind: row.period, from: cursor, until: periodUntil });
      cursor = periodUntil;
    }
    if (
      next !== undefined &&
      alignedUntil !== null &&
      alignedUntil.getTime() < next.effectiveFrom.getTime()
    ) {
      periods.push({
        kind: 'SHORT',
        from: alignedUntil,
        until: next.effectiveFrom,
      });
    }
  });
  return periods.filter(
    (period) =>
      period.until.getTime() > from.getTime() &&
      period.from.getTime() < until.getTime(),
  );
};

/** Her period that holds a civil day, or null before her first row. */
export const trainerPeriodOn = (
  rows: TrainerPeriodRow[],
  day: Date,
): TrainerPeriod | null =>
  trainerPeriodsBetween(rows, day, addDays(day, 1))[0] ?? null;

// The day a change to `kind`, made on `today`, starts: the first start of the
// new period once the one in force today has run out. Rows that start after
// today are the change being replaced, so they are left out.
export const changeStartsOn = (
  rows: TrainerPeriodRow[],
  kind: TrainerPeriodKind,
  today: Date,
): Date => {
  const inForce = rows.filter(
    (row) => row.effectiveFrom.getTime() <= today.getTime(),
  );
  const current = trainerPeriodOn(inForce, today);
  return firstStartFrom(kind, current === null ? today : current.until);
};
