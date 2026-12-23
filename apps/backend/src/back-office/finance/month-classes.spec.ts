import { monthClasses, trainerDays } from './month-classes';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);

const weekly = (
  count: number,
  from: string,
  rest: {
    until?: string;
    pausedFrom?: string;
    pausedUntil?: string;
  } = {},
) =>
  Array.from({ length: count }, () => ({
    effectiveFrom: day(from),
    effectiveUntil: rest.until === undefined ? null : day(rest.until),
    pausedFrom: rest.pausedFrom === undefined ? null : day(rest.pausedFrom),
    pausedUntil: rest.pausedUntil === undefined ? null : day(rest.pausedUntil),
  }));

const january = { until: day('2027-02-01') };

describe('the classes a month counts for the break-even', () => {
  it('counts the 33 a week of the plan while no schedule is published', () => {
    expect(monthClasses([], january)).toBe(143);
  });

  it('counts the published week as a full month, even in the opening month', () => {
    expect(monthClasses(weekly(20, '2027-01-20'), january)).toBe(87);
  });

  it('counts a published schedule that has not started yet', () => {
    expect(
      monthClasses(weekly(20, '2027-01-20'), { until: day('2027-01-01') }),
    ).toBe(87);
  });

  it('counts a change of schedule once, by the week the month ends with', () => {
    const changed = [
      ...weekly(10, '2026-12-01', { until: '2027-01-15' }),
      ...weekly(20, '2027-01-15'),
    ];
    expect(monthClasses(changed, january)).toBe(87);
  });

  it('counts the last published week before the start of a later change', () => {
    const later = [
      ...weekly(10, '2027-01-20', { until: '2027-03-01' }),
      ...weekly(20, '2027-03-01'),
    ];
    expect(monthClasses(later, january)).toBe(43);
    // Before either starts, the first month with classes counts.
    expect(monthClasses(later, { until: day('2027-01-01') })).toBe(43);
  });

  it('keeps a class paused for some days and leaves out one paused for good', () => {
    const paused = [
      ...weekly(20, '2027-01-01', {
        pausedFrom: '2027-01-25',
        pausedUntil: '2027-02-05',
      }),
      ...weekly(5, '2027-01-01', { pausedFrom: '2027-01-10' }),
    ];
    expect(monthClasses(paused, january)).toBe(87);
  });

  it('does not count a schedule that ended before the month did', () => {
    expect(
      monthClasses(
        [
          ...weekly(10, '2026-12-01', { until: '2027-01-31' }),
          ...weekly(20, '2026-12-01'),
        ],
        january,
      ),
    ).toBe(87);
  });
});

describe('who gives the classes of each day', () => {
  const given = (staffMemberId: string, from: string, until?: string) => ({
    ...weekly(1, from, { until })[0],
    trainerStaffMemberId: staffMemberId,
  });
  const month = { from: day('2027-01-01'), until: day('2027-02-01') };

  it('follows the schedule of the day', () => {
    const days = trainerDays(
      [
        given('emma', '2026-12-01', '2027-01-16'),
        given('vale', '2027-01-16'),
        given('sofia', '2026-12-01'),
      ],
      month,
    );
    expect(days).toHaveLength(31);
    expect(days[14].shares).toEqual([
      { staffMemberId: 'emma', share: 0.5 },
      { staffMemberId: 'sofia', share: 0.5 },
    ]);
    expect(days[15].shares).toEqual([
      { staffMemberId: 'vale', share: 0.5 },
      { staffMemberId: 'sofia', share: 0.5 },
    ]);
  });

  it('uses the month’s week for the days before the opening', () => {
    const days = trainerDays([given('emma', '2027-01-20')], month);
    expect(days[0].shares).toEqual([{ staffMemberId: 'emma', share: 1 }]);
  });

  it('is empty while nothing is published', () => {
    expect(trainerDays([], month)).toEqual([]);
  });
});
