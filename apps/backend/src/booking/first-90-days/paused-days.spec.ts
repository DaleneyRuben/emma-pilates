import {
  isPausedOn,
  pausedDaysBetween,
  windowDays,
  withoutPausedDays,
} from './paused-days';

const day = (value: string) => new Date(`${value}T00:00:00.000Z`);
const pauses = [
  { startsOn: day('2026-12-05'), endsOn: day('2026-12-14') },
  { startsOn: day('2026-12-20'), endsOn: day('2026-12-21') },
];

describe('the first 90 days without the paused ones', () => {
  it('counts only the paused days inside the range', () => {
    expect(
      pausedDaysBetween(day('2026-12-10'), day('2026-12-20'), pauses),
    ).toBe(6);
    expect(
      pausedDaysBetween(day('2026-12-15'), day('2026-12-19'), pauses),
    ).toBe(0);
  });

  it('moves the clock by the days already paused', () => {
    expect(
      withoutPausedDays(day('2026-12-01'), day('2026-12-07'), pauses),
    ).toEqual(day('2026-12-04'));
    expect(withoutPausedDays(day('2026-12-01'), day('2026-12-07'), [])).toEqual(
      day('2026-12-01'),
    );
  });

  it('stretches a window over every pause it reaches', () => {
    // Fifteen days from the 1st reach the 25th with ten paused, and so meet
    // the second pause too.
    expect(windowDays(day('2026-12-01'), 15, pauses)).toBe(27);
    expect(windowDays(day('2026-12-01'), 3, pauses)).toBe(3);
  });

  it('knows a paused day', () => {
    expect(isPausedOn(day('2026-12-14'), pauses)).toBe(true);
    expect(isPausedOn(day('2026-12-15'), pauses)).toBe(false);
  });
});
