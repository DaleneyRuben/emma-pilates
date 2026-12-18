import {
  calendarPeriodOf,
  changeStartsOn,
  withMonthlyFromCreation,
  trainerPeriodsBetween,
  type TrainerPeriodRow,
} from './trainer-pay-periods';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const text = (date: Date) => date.toISOString().slice(0, 10);
const shown = (periods: { from: Date; until: Date; kind: string }[]) =>
  periods.map(
    (period) => `${period.kind} ${text(period.from)}..${text(period.until)}`,
  );

// AFT-026 (follow-ups 339 and 339a): a Trainer is paid daily, weekly (Monday
// to Sunday), per quincena (1-15 / 16-end) or monthly.
describe('trainer pay periods', () => {
  it('aligns each period to the calendar', () => {
    // Thursday 17 December 2026.
    const thursday = day('2026-12-17');
    expect(shown([calendarPeriodOf('DAILY', thursday)])).toEqual([
      'DAILY 2026-12-17..2026-12-18',
    ]);
    expect(shown([calendarPeriodOf('WEEKLY', thursday)])).toEqual([
      'WEEKLY 2026-12-14..2026-12-21',
    ]);
    expect(shown([calendarPeriodOf('SEMIMONTHLY', thursday)])).toEqual([
      'SEMIMONTHLY 2026-12-16..2027-01-01',
    ]);
    expect(shown([calendarPeriodOf('SEMIMONTHLY', day('2026-02-15'))])).toEqual(
      ['SEMIMONTHLY 2026-02-01..2026-02-16'],
    );
    expect(shown([calendarPeriodOf('MONTHLY', thursday)])).toEqual([
      'MONTHLY 2026-12-01..2027-01-01',
    ]);
    // Sunday belongs to the week that began on Monday.
    expect(shown([calendarPeriodOf('WEEKLY', day('2026-12-20'))])).toEqual([
      'WEEKLY 2026-12-14..2026-12-21',
    ]);
  });

  it('starts a change after the period in force, the days between paid apart', () => {
    const weekly: TrainerPeriodRow[] = [
      {
        period: 'WEEKLY',
        effectiveFrom: day('2026-12-07'),
        createdAt: day('2026-11-20'),
      },
    ];
    // On Thursday 17 December, weekly to quincenal: the week of 14-20 runs
    // out, Quincenal starts on Friday 1 January, 21-31 December is short.
    expect(text(changeStartsOn(weekly, 'SEMIMONTHLY', day('2026-12-17')))).toBe(
      '2027-01-01',
    );
    // Weekly to daily starts with the next week's Monday.
    expect(text(changeStartsOn(weekly, 'DAILY', day('2026-12-17')))).toBe(
      '2026-12-21',
    );
    // Monthly (from creation) to weekly in November: Monday 7 December.
    const monthly: TrainerPeriodRow[] = [
      {
        period: 'MONTHLY',
        effectiveFrom: day('2026-01-01'),
        createdAt: day('2026-01-01'),
      },
    ];
    expect(text(changeStartsOn(monthly, 'WEEKLY', day('2026-11-20')))).toBe(
      '2026-12-07',
    );
  });

  // Independent review (AFT-027): a short period already running is the
  // period in progress, so a later change starts once it runs out.
  it('starts a change made during a short period once that one runs out', () => {
    const waiting: TrainerPeriodRow[] = [
      {
        period: 'WEEKLY',
        effectiveFrom: day('2026-12-07'),
        createdAt: day('2026-11-20'),
      },
      // Chosen on Wednesday 23 December: short 28-31 December.
      {
        period: 'SEMIMONTHLY',
        effectiveFrom: day('2027-01-01'),
        createdAt: day('2026-12-23'),
      },
    ];
    expect(
      text(changeStartsOn(waiting, 'SEMIMONTHLY', day('2026-12-29'))),
    ).toBe('2027-01-01');
    expect(text(changeStartsOn(waiting, 'MONTHLY', day('2026-12-29')))).toBe(
      '2027-01-01',
    );
    // Before the short period starts, the week in force still decides.
    expect(text(changeStartsOn(waiting, 'MONTHLY', day('2026-12-24')))).toBe(
      '2027-01-01',
    );
    expect(text(changeStartsOn(waiting, 'DAILY', day('2026-12-24')))).toBe(
      '2026-12-28',
    );
  });

  // Independent review (AFT-027): a Trainer with no row covering her start
  // (restored, or made another way) is paid by month from the month she was
  // created, as the migration seeded everyone.
  it('pays by month from her creation month when no row covers it', () => {
    const created = new Date('2026-11-20T02:00:00.000Z'); // 19 Nov in La Paz
    expect(withMonthlyFromCreation([], created)).toEqual([
      {
        period: 'MONTHLY',
        effectiveFrom: day('2026-11-01'),
        createdAt: created,
      },
    ]);
    const weekly: TrainerPeriodRow = {
      period: 'WEEKLY',
      effectiveFrom: day('2026-12-07'),
      createdAt: day('2026-12-01'),
    };
    expect(withMonthlyFromCreation([weekly], created)).toEqual([
      {
        period: 'MONTHLY',
        effectiveFrom: day('2026-11-01'),
        createdAt: created,
      },
      weekly,
    ]);
    const seeded: TrainerPeriodRow = {
      period: 'MONTHLY',
      effectiveFrom: day('2026-11-01'),
      createdAt: day('2026-12-18'),
    };
    expect(withMonthlyFromCreation([seeded, weekly], created)).toEqual([
      seeded,
      weekly,
    ]);
  });

  it('walks her periods, the leftover days of a change as one short period', () => {
    const rows: TrainerPeriodRow[] = [
      {
        period: 'MONTHLY',
        effectiveFrom: day('2026-01-01'),
        createdAt: day('2026-01-01'),
      },
      // Chosen on 20 November: weekly from Monday 7 December.
      {
        period: 'WEEKLY',
        effectiveFrom: day('2026-12-07'),
        createdAt: new Date('2026-11-20T15:00:00.000Z'),
      },
      // Chosen on 17 December: quincenal from Friday 1 January.
      {
        period: 'SEMIMONTHLY',
        effectiveFrom: day('2027-01-01'),
        createdAt: new Date('2026-12-17T13:41:00.000Z'),
      },
    ];
    expect(
      shown(trainerPeriodsBetween(rows, day('2026-11-01'), day('2027-01-20'))),
    ).toEqual([
      'MONTHLY 2026-11-01..2026-12-01',
      'SHORT 2026-12-01..2026-12-07',
      'WEEKLY 2026-12-07..2026-12-14',
      'WEEKLY 2026-12-14..2026-12-21',
      'SHORT 2026-12-21..2027-01-01',
      'SEMIMONTHLY 2027-01-01..2027-01-16',
      'SEMIMONTHLY 2027-01-16..2027-02-01',
    ]);
  });

  it('starts a new Trainer’s first period on the day she was created', () => {
    const rows: TrainerPeriodRow[] = [
      // Created on Wednesday 9 December, weekly.
      {
        period: 'WEEKLY',
        effectiveFrom: day('2026-12-09'),
        createdAt: day('2026-12-09'),
      },
    ];
    expect(
      shown(trainerPeriodsBetween(rows, day('2026-12-01'), day('2026-12-21'))),
    ).toEqual([
      'WEEKLY 2026-12-09..2026-12-14',
      'WEEKLY 2026-12-14..2026-12-21',
    ]);
  });

  it('runs a row whole up to a change recorded before the row began', () => {
    const rows: TrainerPeriodRow[] = [
      {
        period: 'DAILY',
        effectiveFrom: day('2027-06-01'),
        createdAt: day('2027-05-20'),
      },
      {
        period: 'MONTHLY',
        effectiveFrom: day('2027-06-04'),
        createdAt: day('2027-05-20'),
      },
    ];
    expect(
      shown(trainerPeriodsBetween(rows, day('2027-06-01'), day('2027-06-05'))),
    ).toEqual([
      'DAILY 2027-06-01..2027-06-02',
      'DAILY 2027-06-02..2027-06-03',
      'DAILY 2027-06-03..2027-06-04',
      'MONTHLY 2027-06-04..2027-07-01',
    ]);
  });

  it('has no period before her first row and none for no rows', () => {
    expect(
      trainerPeriodsBetween([], day('2026-12-01'), day('2027-01-01')),
    ).toEqual([]);
  });

  it('returns only the periods that overlap the window, whole', () => {
    const rows: TrainerPeriodRow[] = [
      {
        period: 'SEMIMONTHLY',
        effectiveFrom: day('2026-01-01'),
        createdAt: day('2026-01-01'),
      },
    ];
    expect(
      shown(trainerPeriodsBetween(rows, day('2026-12-10'), day('2026-12-17'))),
    ).toEqual([
      'SEMIMONTHLY 2026-12-01..2026-12-16',
      'SEMIMONTHLY 2026-12-16..2027-01-01',
    ]);
  });
});
