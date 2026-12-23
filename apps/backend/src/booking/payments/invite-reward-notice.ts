import type { NewNotification } from '../../notifications/prisma-notification-store';

/**
 * Idea 17 (owner, 2026-12-23): the host won a class. It never says who bought
 * a Plan nor which, as it reads on the lock screen. One per class won: a void
 * that undid the first one lets the friend's next Plan win it again.
 */
export const inviteRewardNotice = (facts: {
  accountId: string;
  guestPassId: string;
  /** The friend's Payment that won it. */
  paymentId: string;
  /** The Plan that got the class; null when the next one she buys will. */
  subscriptionId: string | null;
  occurredAt: Date;
}): NewNotification => ({
  accountId: facts.accountId,
  category: 'subscription_payment',
  type: 'guest_pass_reward',
  businessEventKey: `guest-pass-reward:${facts.guestPassId}:${facts.paymentId}`,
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
