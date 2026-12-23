import type { Prisma } from '../../generated/prisma/client';
import type {
  NewNotification,
  NotificationRecorder,
} from '../../notifications/prisma-notification-store';

/**
 * Idea 17 (owner, 2026-12-23): the host won a class. It never says who bought
 * a Plan nor which, as it reads on the lock screen. One per Payment of
 * the friend: a void that undid the class lets her next Plan win it again.
 */
const inviteRewardNotice = (facts: {
  accountId: string;
  /** The friend's Payment that won it. */
  paymentId: string;
  /** The Plan that got the class; null when the next one she buys will. */
  subscriptionId: string | null;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'subscription_payment',
  type: 'guest_pass_reward',
  businessEventKey: `guest-pass-reward:${facts.paymentId}`,
  title: '¡Ganaste una clase!',
  message:
    facts.subscriptionId === null
      ? 'La sumaremos a tu próximo plan, por invitar a una amiga.'
      : 'Ya está en tu plan, por invitar a una amiga.',
  destination:
    facts.subscriptionId === null
      ? { type: 'plans', id: null }
      : { type: 'subscription', id: facts.subscriptionId },
  occurredAt: facts.occurredAt,
});

/** Tells the host, if she has an account, where the class she won went. */
export const tellInviteReward = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  reward: {
    hostClientId: string;
    paymentId: string;
    subscriptionId: string | null;
    occurredAt: Date;
  },
): Promise<void> => {
  const account = await transaction.account.findFirst({
    where: { clientId: reward.hostClientId, deletedAt: null },
    select: { id: true },
  });
  if (account === null) return;
  await recordNotification(
    transaction,
    inviteRewardNotice({ ...reward, accountId: account.id }),
  );
};
