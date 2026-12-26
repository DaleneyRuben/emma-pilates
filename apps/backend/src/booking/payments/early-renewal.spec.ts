import { decideRenewal } from './early-renewal';
import { PaymentRuleError } from './payment-errors';

const civil = (date: string): Date => new Date(`${date}T00:00:00.000Z`);
const today = civil('2026-10-23');
const day = 24 * 60 * 60 * 1_000;

const current = {
  id: 'current',
  startsOn: civil('2026-10-01'),
  endsOn: new Date(today.getTime() + 2 * day),
  remainingClassAllowance: 2,
  extraClasses: 0,
  futureBookedCount: 0,
  courtesy: false,
};

// booking ADR-0005: one future Subscription. Classes left queue it the day
// after the current end; none left starts it on the chosen date and ends
// the current one the day before.
describe('decideRenewal', () => {
  it('starts the day after the current end while classes remain', () => {
    expect(
      decideRenewal({
        today,
        current,
        futureSubscriptionId: null,
        requested: today,
      }),
    ).toEqual({
      startsOn: civil('2026-10-26'),
      chosen: false,
      subscriptionIdToEndEarly: null,
    });
  });

  it('keeps the day a sale was moved to, past the window it was sold in', () => {
    const far = civil('2027-03-01');
    const context = {
      today,
      current,
      futureSubscriptionId: null,
      requested: far,
    };
    expect(() => decideRenewal(context)).toThrow();
    expect(decideRenewal({ ...context, sold: true }).startsOn).toEqual(far);
  });

  it('keeps the day of a sale made with none left when one came back since', () => {
    expect(
      decideRenewal({
        today,
        current,
        futureSubscriptionId: null,
        requested: civil('2026-10-24'),
        sold: true,
      }),
    ).toEqual({
      startsOn: civil('2026-10-24'),
      chosen: false,
      subscriptionIdToEndEarly: 'current',
      endsOn: today,
      classesMove: 'all',
    });
  });

  it('counts a future booked Session as a class still held', () => {
    expect(
      decideRenewal({
        today,
        current: {
          ...current,
          remainingClassAllowance: 0,
          futureBookedCount: 1,
        },
        futureSubscriptionId: null,
        requested: today,
      }).startsOn,
    ).toEqual(civil('2026-10-26'));
  });

  it('counts extra classes left as classes still held (H14)', () => {
    expect(
      decideRenewal({
        today,
        current: { ...current, remainingClassAllowance: 0, extraClasses: 1 },
        futureSubscriptionId: null,
        requested: today,
      }).startsOn,
    ).toEqual(civil('2026-10-26'));
  });

  it('never queues behind a Guest Pass or Courtesy Access (H17)', () => {
    expect(
      decideRenewal({
        today,
        current: { ...current, courtesy: true, futureBookedCount: 1 },
        futureSubscriptionId: null,
        requested: today,
      }),
    ).toEqual({
      startsOn: today,
      chosen: true,
      subscriptionIdToEndEarly: 'current',
      endsOn: civil('2026-10-22'),
    });
  });

  it('starts on the chosen date and ends the current Subscription the day before when nothing is left', () => {
    expect(
      decideRenewal({
        today,
        current: {
          ...current,
          endsOn: new Date(today.getTime() + 9 * day),
          remainingClassAllowance: 0,
        },
        futureSubscriptionId: null,
        requested: today,
      }),
    ).toEqual({
      startsOn: today,
      chosen: true,
      subscriptionIdToEndEarly: 'current',
      endsOn: civil('2026-10-22'),
    });
  });

  // booking ADR-0013: the next Plan chooses a day from the day after the
  // current end through 28 days after it.
  it('starts on the chosen day inside the next Plan window', () => {
    expect(
      decideRenewal({
        today,
        current,
        futureSubscriptionId: null,
        requested: civil('2026-11-12'),
      }),
    ).toEqual({
      startsOn: civil('2026-11-12'),
      chosen: false,
      subscriptionIdToEndEarly: null,
    });
  });

  it('accepts the 28th day after the current end', () => {
    expect(
      decideRenewal({
        today,
        current,
        futureSubscriptionId: null,
        requested: civil('2026-11-22'),
      }).startsOn,
    ).toEqual(civil('2026-11-22'));
  });

  it('refuses a day past the next Plan window', () => {
    let caught: unknown = null;
    try {
      decideRenewal({
        today,
        current,
        futureSubscriptionId: null,
        requested: civil('2026-11-23'),
      });
    } catch (error) {
      caught = error;
    }

    expect(caught instanceof PaymentRuleError ? caught.code : null).toBe(
      'start_date_out_of_window',
    );
  });

  it('refuses a second future Subscription', () => {
    let caught: unknown = null;
    try {
      decideRenewal({
        today,
        current,
        futureSubscriptionId: 'already-queued',
        requested: null,
      });
    } catch (error) {
      caught = error;
    }

    expect(caught).toBeInstanceOf(PaymentRuleError);
    expect(caught instanceof PaymentRuleError ? caught.code : null).toBe(
      'future_subscription_exists',
    );
  });
});
