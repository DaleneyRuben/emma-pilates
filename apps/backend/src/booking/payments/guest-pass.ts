import { boliviaMonth } from '../../time/bolivia-time';

export type GuestPassBookingDecision = {
  code: 'guest_pass_already_used' | 'guest_pass_last_place';
  detail: string;
};

// BKM-014, decisions §5.3. A Guest Pass spends a courtesy class that is not
// a first Plan. The last place stays for a paying Client.
export const decideGuestPassBooking = (input: {
  placesLeft: number;
  guestPassesAlreadyUsed: number;
}): GuestPassBookingDecision | null => {
  if (input.guestPassesAlreadyUsed > 0) {
    return {
      code: 'guest_pass_already_used',
      detail: 'A Guest Pass is once in a lifetime',
    };
  }
  if (input.placesLeft <= 1) {
    return {
      code: 'guest_pass_last_place',
      detail: 'A Guest Pass cannot take the last place',
    };
  }
  return null;
};

// Verification must keep succeeding when the sentence changes. The code is
// the contract; the sentence is not.
export const isMonthlyInviteSpent = (error: {
  code?: string;
  message?: string;
}): boolean => error.code === 'guest_pass_monthly_limit';

export type MonthlyInvites = {
  /** How many free classes a host may give that month. */
  limit: number;
  /** How many she gave, waiting ones too; a lower limit leaves it above. */
  given: number;
  /** How many of them are left. */
  left: number;
};

/** What is left of the calendar month of `at`, in America/La_Paz. */
export const monthlyInvites = (input: {
  at: Date;
  invitations: readonly Date[];
  limit: number;
}): MonthlyInvites => {
  const month = boliviaMonth(input.at).getTime();
  const given = input.invitations.filter(
    (invitedAt) => boliviaMonth(invitedAt).getTime() === month,
  ).length;
  return {
    limit: input.limit,
    given,
    left: Math.max(0, input.limit - given),
  };
};

/** The first day of the next month, when she may give one again. */
export const nextInviteMonth = (at: Date): Date => {
  const month = boliviaMonth(at);
  return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
};

export type InviteRewardDecision = {
  subscriptionId: string | null;
  owed: boolean;
};

export const decideInviteReward = (input: {
  alreadyRewarded: boolean;
  currentSubscriptionId: string | null;
  // The host's own Guest Pass is never a real Subscription. The +1 waits
  // for her current real Plan, or her next one (FIX-005).
  currentSubscriptionIsGuestPass?: boolean;
}): InviteRewardDecision | null => {
  if (input.alreadyRewarded) return null;
  const realSubscriptionId =
    input.currentSubscriptionIsGuestPass === true
      ? null
      : input.currentSubscriptionId;
  return {
    subscriptionId: realSubscriptionId,
    owed: realSubscriptionId === null,
  };
};
