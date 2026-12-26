import { invitationOf } from './referral-invitation';

// BKM-014 and the testing session (#20 + #22): a friend's invitation as
// «Tus invitadas» shows it, read from the Guest Pass she received, if any.
describe("a friend's invitation", () => {
  it('has no free class when no Guest Pass was opened for her', () => {
    expect(invitationOf(null)).toEqual({
      invitationStatus: 'registered',
      freeClass: false,
      inviteReward: 'none',
    });
  });

  // R22 (owner, 2026-12-24): the host wins her class with or without a pass.
  it.each(['granted', 'owed'] as const)(
    'says that the class of the host is %s when a friend with no pass bought',
    (inviteReward) => {
      expect(
        invitationOf(null, { waits: false, bought: true, inviteReward }),
      ).toEqual({
        invitationStatus: 'bought',
        freeClass: true,
        inviteReward,
      });
    },
  );

  it('names no class when the desk moved the code to another host', () => {
    expect(
      invitationOf(null, { waits: false, bought: true, inviteReward: 'none' }),
    ).toEqual({
      invitationStatus: 'bought',
      freeClass: false,
      inviteReward: 'none',
    });
  });

  it.each([
    [
      { bookingId: null, rewardedAt: null, rewardOwed: false },
      'registered',
      'none',
    ],
    [
      { bookingId: 'b', rewardedAt: null, rewardOwed: false },
      'class_booked',
      'none',
    ],
    [
      { bookingId: 'b', rewardedAt: new Date(), rewardOwed: false },
      'bought',
      'granted',
    ],
    [{ bookingId: 'b', rewardedAt: null, rewardOwed: true }, 'bought', 'owed'],
  ] as const)(
    'reads %o as %s, with her free class',
    (pass, status, inviteReward) => {
      expect(invitationOf(pass)).toEqual({
        invitationStatus: status,
        freeClass: true,
        inviteReward,
      });
    },
  );
});
