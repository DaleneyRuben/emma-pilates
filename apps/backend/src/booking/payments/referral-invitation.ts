import type { InvitationStatus } from './payment-views';

type ReceivedGuestPass = {
  bookingId: string | null;
  rewardedAt: Date | null;
  rewardOwed: boolean;
};

/** The class the host wins: on her Plan, owed to her next one, or not won. */
export type InviteReward = 'none' | 'owed' | 'granted';

export type InvitationWithoutPass = {
  waits: boolean;
  /** She activated her account and has her first Plan. */
  bought: boolean;
  inviteReward: InviteReward;
};

/**
 * BKM-014: a friend's invitation as «Tus invitadas» shows it, read from the
 * Guest Pass she received. With none, she has no free class to book, unless
 * it `waits` for the first day of the host's Plan. When she buys, the host
 * wins a class either way (booking ADR-0021); `freeClass` stays true then, so
 * the apps before 1.7.0 say what the host won.
 */
export const invitationOf = (
  pass: ReceivedGuestPass | null,
  withoutPass: InvitationWithoutPass = {
    waits: false,
    bought: false,
    inviteReward: 'none',
  },
): {
  invitationStatus: InvitationStatus;
  freeClass: boolean;
  inviteReward: InviteReward;
} => {
  if (pass === null) {
    const { waits, bought, inviteReward } = withoutPass;
    const won = inviteReward !== 'none';
    return {
      invitationStatus: bought || won ? 'bought' : 'registered',
      freeClass: waits || won,
      inviteReward,
    };
  }
  const inviteReward =
    pass.rewardedAt !== null ? 'granted' : pass.rewardOwed ? 'owed' : 'none';
  const invitationStatus: InvitationStatus =
    inviteReward !== 'none'
      ? 'bought'
      : pass.bookingId !== null
        ? 'class_booked'
        : 'registered';
  return { invitationStatus, freeClass: true, inviteReward };
};
