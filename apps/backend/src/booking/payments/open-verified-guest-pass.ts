import type { Prisma } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { boughtOrHasPlan } from './friend-has-plan';
import { isMonthlyInviteSpent } from './guest-pass';
import { hasPaidPlanInForce } from './host-paid-plan';
import { GuestPassError, openGuestPass } from './open-guest-pass';
import { readWaitingInvitations } from './waiting-invitations';

type Transaction = Prisma.TransactionClient;

// The monthly invite is spent here, once her email is verified or her
// invitation is activated. The host's month is already used, she has no paid
// Plan (walkthrough n.º 22), the friend bought first (reception charges her
// before she activates), or she has no Client code: either way verification succeeds and no pass is opened. While the host's paid Plan has
// not started it opens later (`open-waiting-guest-passes.ts`).
export const openGuestPassForVerifiedClient = async (
  transaction: Transaction,
  input: { friendClientId: string; authorAccountId: string; now: Date },
): Promise<void> => {
  const acquisition = await transaction.clientAcquisition.findFirst({
    where: { clientId: input.friendClientId, deletedAt: null },
    select: { referrerClientId: true },
  });
  if (acquisition?.referrerClientId == null) return;
  const existing = await transaction.guestPass.findFirst({
    where: { friendClientId: input.friendClientId, deletedAt: null },
    select: { id: true },
  });
  if (existing !== null) return;
  if (
    await boughtOrHasPlan(transaction, {
      clientId: input.friendClientId,
      today: boliviaDate(input.now),
    })
  ) {
    return;
  }
  if (
    !(await hasPaidPlanInForce(
      transaction,
      acquisition.referrerClientId,
      input.now,
    ))
  ) {
    return;
  }
  const waiting = (
    await readWaitingInvitations(transaction, acquisition.referrerClientId)
  ).filter(({ friendClientId }) => friendClientId !== input.friendClientId);
  try {
    await openGuestPass(transaction, {
      hostClientId: acquisition.referrerClientId,
      friendClientId: input.friendClientId,
      authorAccountId: input.authorAccountId,
      now: input.now,
      heldInvitations: waiting.map(({ registeredAt }) => registeredAt),
    });
  } catch (error) {
    if (error instanceof GuestPassError && isMonthlyInviteSpent(error)) {
      return;
    }
    throw error;
  }
};
