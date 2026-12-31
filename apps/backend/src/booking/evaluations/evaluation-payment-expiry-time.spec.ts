import {
  expiringNoticeDue,
  paymentExpiringNoticeAt,
} from './evaluation-payment-expiry-time';

// Bolivia is UTC-4.
const bolivia = (day: string, time: string) =>
  new Date(`2026-11-${day}T${time}:00.000-04:00`);

describe('when the Administrator hears of a payment about to lapse', () => {
  it.each([
    ['16:00', bolivia('27', '12:00')],
    ['12:00', bolivia('27', '08:00')],
    ['11:59', bolivia('26', '20:00')],
    ['03:00', bolivia('26', '20:00')],
    ['01:00', bolivia('26', '20:00')],
    ['00:59', bolivia('26', '20:59')],
  ])('one that lapses at %s', (time, at) => {
    expect(paymentExpiringNoticeAt(bolivia('27', time))).toEqual(at);
  });

  it('never at night, however late the receipt came, nor once it lapsed', () => {
    const lapses = bolivia('27', '11:00');
    expect(expiringNoticeDue(lapses, bolivia('26', '20:30'))).toBe(true);
    expect(expiringNoticeDue(lapses, bolivia('26', '23:00'))).toBe(false);
    expect(expiringNoticeDue(lapses, bolivia('27', '07:59'))).toBe(false);
    expect(expiringNoticeDue(lapses, bolivia('27', '08:00'))).toBe(true);
    expect(expiringNoticeDue(lapses, bolivia('27', '11:00'))).toBe(false);
  });
});
