import { pushExpiry } from './push-expiry';

// Bolivia is four hours behind UTC.
const bolivia = (day: number, hour: number, minute = 0): Date =>
  new Date(Date.UTC(2026, 11, day, hour + 4, minute));

// 11C: its title says «mañana» or the time alone, so it is false once that
// day ends or the class starts.
describe('when a class reminder stops being true', () => {
  const expiry = (
    createdAt: Date,
    classStartsAt: Date | null,
    type = 'class_reminder_day',
  ) => pushExpiry({ type, createdAt, classStartsAt });

  it('expires at the midnight in Bolivia after the evening before', () => {
    expect(
      expiry(bolivia(2, 20), bolivia(3, 8), 'class_reminder_hour'),
    ).toEqual(bolivia(3, 0));
    expect(expiry(bolivia(2, 19), bolivia(3, 19))).toEqual(bolivia(3, 0));
    expect(expiry(bolivia(2, 23, 59), bolivia(3, 23))).toEqual(bolivia(3, 0));
  });

  it('expires when the class starts, on its own day', () => {
    expect(
      expiry(bolivia(3, 16), bolivia(3, 19), 'class_reminder_hour'),
    ).toEqual(bolivia(3, 19));
    expect(expiry(bolivia(3, 0), bolivia(3, 19))).toEqual(bolivia(3, 19));
  });

  it('keeps the midnight when the class cannot be read', () => {
    expect(expiry(bolivia(2, 19), null)).toEqual(bolivia(3, 0));
  });

  it('never expires any other notice', () => {
    expect(
      expiry(bolivia(2, 19), bolivia(3, 19), 'evaluation_reminder_day'),
    ).toBeNull();
    expect(
      expiry(bolivia(2, 19), bolivia(3, 19), 'waitlist_promoted'),
    ).toBeNull();
  });
});
