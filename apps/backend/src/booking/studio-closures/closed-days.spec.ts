import {
  addOpenDays,
  addOpenDaysToStart,
  daysOf,
  endAfterOpenDays,
  noClosedDays,
  openDaysIn,
} from './closed-days';

const day = (value: string) => new Date(`2026-${value}T00:00:00.000Z`);
const range = (startsOn: string, endsOn: string) => ({
  startsOn: day(startsOn),
  endsOn: day(endsOn),
});
const closed = new Set(daysOf(range('11-30', '12-02')));

describe('counting in the days the studio is open', () => {
  it('counts every day without a closure', () => {
    expect(openDaysIn(range('11-28', '12-04'), noClosedDays)).toBe(7);
    expect(addOpenDays(day('11-28'), 3, noClosedDays)).toEqual(day('12-01'));
    expect(addOpenDays(day('12-01'), -3, noClosedDays)).toEqual(day('11-28'));
  });

  it('skips the closed days', () => {
    expect(openDaysIn(range('11-28', '12-04'), closed)).toBe(4);
    expect(openDaysIn(range('11-30', '12-02'), closed)).toBe(0);
  });

  it('jumps the closure going forward and coming back', () => {
    expect(addOpenDays(day('11-29'), 1, closed)).toEqual(day('12-03'));
    expect(addOpenDays(day('12-03'), -1, closed)).toEqual(day('11-29'));
    expect(addOpenDays(day('12-04'), -1, closed)).toEqual(day('12-03'));
  });

  it('leaves an end where it is when nothing is added', () => {
    expect(addOpenDays(day('12-01'), 0, closed)).toEqual(day('12-01'));
  });

  it('ends a plan sold inside the closure as many days later', () => {
    // 1 and 2 December are closed: thirty open days from the 3rd.
    expect(endAfterOpenDays(day('12-01'), 30, closed)).toEqual(
      new Date('2027-01-01T00:00:00.000Z'),
    );
    expect(endAfterOpenDays(day('12-01'), 2, closed)).toEqual(day('12-04'));
    expect(endAfterOpenDays(day('12-05'), 2, closed)).toEqual(day('12-06'));
  });

  it('moves a start by open days, and coming back undoes going', () => {
    const start = (text: string) => new Date(`${text}T00:00:00.000Z`);
    const three = new Set(
      ['2026-10-06', '2026-10-07', '2026-10-08'].map((text) =>
        start(text).getTime(),
      ),
    );
    const later = addOpenDaysToStart(start('2026-10-05'), 5, three);
    expect(later).toEqual(start('2026-10-13'));
    expect(addOpenDaysToStart(later, -5, three)).toEqual(start('2026-10-05'));
    expect(addOpenDaysToStart(start('2026-10-07'), 0, three)).toEqual(
      start('2026-10-07'),
    );
    expect(addOpenDaysToStart(start('2026-10-07'), 1, three)).toEqual(
      start('2026-10-10'),
    );
  });
});
