import {
  decideGuestPassBooking,
  decideInviteReward,
  isMonthlyInviteSpent,
  monthlyInvites,
  nextInviteMonth,
} from './guest-pass';

// BKM-014, decisions §5.3: a Guest Pass is one free class in a lifetime, and
// it cannot take the last place in a Session. A normal Booking still can.
describe('decideGuestPassBooking', () => {
  const pass = { placesLeft: 3, guestPassesAlreadyUsed: 0 };

  it('refuses a second guest pass for the same friend', () => {
    expect(
      decideGuestPassBooking({ ...pass, guestPassesAlreadyUsed: 1 }),
    ).toEqual({
      code: 'guest_pass_already_used',
      detail: 'A Guest Pass is once in a lifetime',
    });
  });

  it('refuses the last place in a Session', () => {
    expect(decideGuestPassBooking({ ...pass, placesLeft: 1 })).toEqual({
      code: 'guest_pass_last_place',
      detail: 'A Guest Pass cannot take the last place',
    });
  });

  it('allows the class when a place remains that is not the last', () => {
    expect(decideGuestPassBooking(pass)).toBeNull();
  });
});

// The month is the calendar one, in America/La_Paz.
describe('monthlyInvites', () => {
  const october = new Date('2026-10-15T15:00:00.000Z');
  const left = (at: Date, invitations: Date[], limit = 1) =>
    monthlyInvites({ at, invitations, limit }).left;

  it('has none left after an invitation in the same calendar month', () => {
    expect(left(october, [new Date('2026-10-01T04:00:00.000Z')])).toBe(0);
  });

  it('starts again the next month', () => {
    expect(left(new Date('2026-11-01T04:30:00.000Z'), [october])).toBe(1);
  });

  it('counts an invitation at 20:30 La Paz on the last day as this month', () => {
    const lastEvening = new Date('2026-11-01T00:30:00.000Z');
    expect(left(lastEvening, [new Date('2026-10-01T04:30:00.000Z')])).toBe(0);
    expect(nextInviteMonth(lastEvening)).toEqual(new Date('2026-11-01'));
    expect(nextInviteMonth(new Date('2026-12-31T15:00:00.000Z'))).toEqual(
      new Date('2027-01-01'),
    );
  });

  it('follows the number, and never goes below none', () => {
    expect(left(october, [october], 3)).toBe(2);
    expect(left(october, [october, october], 1)).toBe(0);
  });

  it('treats a changed monthly-limit sentence as the same refusal', () => {
    expect(
      isMonthlyInviteSpent({
        code: 'guest_pass_monthly_limit',
        message: 'The studio changed how it explains the monthly invite',
      }),
    ).toBe(true);
  });
});

// The host's +1 lands once, on her current Subscription, or is owed to her
// next one when she has none.
describe('decideInviteReward', () => {
  it('applies once on the current Subscription', () => {
    expect(
      decideInviteReward({
        alreadyRewarded: false,
        currentSubscriptionId: 'current',
      }),
    ).toEqual({ subscriptionId: 'current', owed: false });
  });

  it('owes the class to the next Subscription when none is current', () => {
    expect(
      decideInviteReward({
        alreadyRewarded: false,
        currentSubscriptionId: null,
      }),
    ).toEqual({ subscriptionId: null, owed: true });
  });

  it('grants nothing more on a retry', () => {
    expect(
      decideInviteReward({
        alreadyRewarded: true,
        currentSubscriptionId: 'current',
      }),
    ).toBeNull();
  });

  it("owes the class when the host's only Subscription is her own Guest Pass", () => {
    expect(
      decideInviteReward({
        alreadyRewarded: false,
        currentSubscriptionId: 'host-guest-pass',
        currentSubscriptionIsGuestPass: true,
      }),
    ).toEqual({ subscriptionId: null, owed: true });
  });
});
