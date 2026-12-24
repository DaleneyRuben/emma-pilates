import type { Prisma } from '../../generated/prisma/client';
import { SubscriptionState } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { recordAllowanceAdjustment } from './allowance-adjustments';
import type { AdjustmentAuthor } from './allowance-adjustments';
import { decideInviteReward } from './guest-pass';
import { paidPlanWhere } from './host-paid-plan';
import { tellInviteReward } from './invite-reward-notice';
import { readRewardsWithoutPass } from './reward-without-pass';
import { readWaitingInvitations } from './waiting-invitations';

type Transaction = Prisma.TransactionClient;

// Her current Subscription or, before its first day, her paid Plan yet to
// start (booking ADR-0021). Never her own Guest Pass.
const findRewardSubscription = async (
  transaction: Transaction,
  hostClientId: string,
  now: Date,
): Promise<{ id: string } | null> => {
  const today = boliviaDate(now);
  const notGuestPass = { guestPasses: { none: { deletedAt: null } } };
  const current = await transaction.subscription.findFirst({
    where: {
      clientId: hostClientId,
      state: SubscriptionState.ACTIVE,
      startsOn: { lte: today },
      endsOn: { gte: today },
      ...notGuestPass,
    },
    orderBy: [{ endsOn: 'desc' }, { id: 'desc' }],
    select: { id: true },
  });
  if (current !== null) return current;
  return transaction.subscription.findFirst({
    where: {
      ...paidPlanWhere,
      clientId: hostClientId,
      startsOn: { gt: today },
      ...notGuestPass,
    },
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
};

/**
 * She bought before her free class opened, or before she registered: with no
 * pass to hold the reward, it goes straight to the host's Plan, once for each
 * friend. With no Plan to take it the host is told that her next one will, and
 * the hourly job (`reward-hosts-without-pass.ts`) gives it then.
 */
export const grantRewardWithoutPass = async (
  transaction: Transaction,
  input: {
    friendClientId: string;
    author: AdjustmentAuthor;
    now: Date;
    correlationId: string;
    recordNotification: NotificationRecorder;
  },
): Promise<boolean> => {
  const acquisition = await transaction.clientAcquisition.findFirst({
    where: { clientId: input.friendClientId, deletedAt: null },
    select: { referrerClientId: true },
  });
  const hostClientId = acquisition?.referrerClientId ?? null;
  if (hostClientId === null) return false;
  const waiting = await readWaitingInvitations(transaction, hostClientId);
  if (
    !waiting.some(
      ({ friendClientId }) => friendClientId === input.friendClientId,
    )
  ) {
    return false;
  }
  const earlier = await readRewardsWithoutPass(transaction, [
    input.friendClientId,
  ]);
  if (earlier.size > 0) return false;
  const plan = await findRewardSubscription(
    transaction,
    hostClientId,
    input.now,
  );
  await tellInviteReward(transaction, input.recordNotification, {
    hostClientId,
    paymentId: input.correlationId,
    subscriptionId: plan?.id ?? null,
    occurredAt: input.now,
  });
  if (plan === null) return false;
  await recordAllowanceAdjustment(transaction, {
    subscriptionId: plan.id,
    clientId: hostClientId,
    classes: 1,
    reason: 'invite_converted',
    author: input.author,
    now: input.now,
    correlationId: input.correlationId,
  });
  return true;
};

// BKM-014: when the friend buys her first real Plan, the host gets +1 class
// on her current Subscription, or the class is owed to her next one. A retry
// finds the pass already rewarded and grants nothing more. The Bs 60 credit
// award stays until PAY-005 (#157) removes it.
export const grantInviteReward = async (
  transaction: Transaction,
  input: {
    friendClientId: string;
    author: AdjustmentAuthor;
    now: Date;
    /** The friend's Payment. */
    correlationId: string;
    recordNotification: NotificationRecorder;
  },
): Promise<void> => {
  const pass = await transaction.guestPass.findFirst({
    where: { friendClientId: input.friendClientId, deletedAt: null },
    select: {
      id: true,
      hostClientId: true,
      rewardedAt: true,
      rewardOwed: true,
    },
  });
  if (pass === null) {
    await grantRewardWithoutPass(transaction, input);
    return;
  }

  // She bought before her pass opened and that sale was voided once the host
  // had used her class: it stays, and this sale earns no other.
  const kept = (
    await readRewardsWithoutPass(transaction, [input.friendClientId])
  ).get(input.friendClientId);
  if (pass.rewardedAt === null && kept !== undefined) {
    await transaction.guestPass.updateMany({
      where: { id: pass.id, rewardedAt: null, deletedAt: null },
      data: {
        rewardSubscriptionId: kept.subscriptionId,
        rewardedAt: input.now,
        rewardOwed: false,
      },
    });
    return;
  }
  const target = await findRewardSubscription(
    transaction,
    pass.hostClientId,
    input.now,
  );
  const decision = decideInviteReward({
    alreadyRewarded: pass.rewardedAt !== null,
    currentSubscriptionId: target?.id ?? null,
  });
  if (decision === null) return;
  // A class already owed is not news when her friend buys again.
  if (!(pass.rewardOwed && decision.owed)) {
    await tellInviteReward(transaction, input.recordNotification, {
      hostClientId: pass.hostClientId,
      paymentId: input.correlationId,
      subscriptionId: decision.subscriptionId,
      occurredAt: input.now,
    });
  }
  if (decision.subscriptionId === null) {
    await transaction.guestPass.updateMany({
      where: { id: pass.id, rewardedAt: null, deletedAt: null },
      data: { rewardOwed: true },
    });
    return;
  }

  await recordAllowanceAdjustment(transaction, {
    subscriptionId: decision.subscriptionId,
    clientId: pass.hostClientId,
    classes: 1,
    reason: 'invite_converted',
    author: input.author,
    now: input.now,
    correlationId: input.correlationId,
  });
  await transaction.guestPass.updateMany({
    where: { id: pass.id, rewardedAt: null, deletedAt: null },
    data: {
      rewardSubscriptionId: decision.subscriptionId,
      rewardedAt: input.now,
    },
  });
};

// The class owed when she had no Subscription, collected by the next one she
// activates. One pass at a time, oldest first.
export const collectOwedInviteReward = async (
  transaction: Transaction,
  input: {
    hostClientId: string;
    subscriptionId: string;
    author: AdjustmentAuthor;
    now: Date;
    correlationId: string;
  },
): Promise<void> => {
  const owed = await transaction.guestPass.findFirst({
    where: {
      hostClientId: input.hostClientId,
      rewardOwed: true,
      rewardedAt: null,
      deletedAt: null,
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: { id: true },
  });
  if (owed === null) return;
  // The class is owed to her next real Subscription. Collecting it onto her
  // own Guest Pass would spend the reward on a class she cannot keep.
  const landsOnGuestPass = await transaction.guestPass.findFirst({
    where: { courtesySubscriptionId: input.subscriptionId, deletedAt: null },
    select: { id: true },
  });
  if (landsOnGuestPass !== null) return;
  await recordAllowanceAdjustment(transaction, {
    subscriptionId: input.subscriptionId,
    clientId: input.hostClientId,
    classes: 1,
    reason: 'invite_converted',
    author: input.author,
    now: input.now,
    correlationId: input.correlationId,
  });
  await transaction.guestPass.updateMany({
    where: { id: owed.id, rewardedAt: null, deletedAt: null },
    data: {
      rewardSubscriptionId: input.subscriptionId,
      rewardedAt: input.now,
      rewardOwed: false,
    },
  });
};
