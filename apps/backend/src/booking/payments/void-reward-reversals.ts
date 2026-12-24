import type { Prisma } from '../../generated/prisma/client';
import {
  AllowanceAdjustmentReason,
  BookingState,
  PaymentKind,
  PaymentMethod,
  PaymentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import { netAllowanceClasses } from '../commands/net-allowance';
import { recordAllowanceAdjustment } from './allowance-adjustments';
import { readRewardsWithoutPass } from './reward-without-pass';
import type { VoidAudit, VoidContext } from './void-reversals';

type Transaction = Prisma.TransactionClient;

// Another confirmed real Plan sale of the same Client: a sale recorded twice
// and voided once still leaves her a real buyer.
// A founder place hangs on a Plan, never on a single class.
export const otherRealSale = (
  transaction: Transaction,
  context: VoidContext,
  sale: 'any' | 'plan' = 'any',
) =>
  transaction.payment.findFirst({
    where: {
      clientId: context.clientId,
      id: { not: context.paymentId },
      kind: PaymentKind.PLAN,
      state: PaymentState.CONFIRMED,
      method: { not: PaymentMethod.COURTESY },
      planPriceCentavos: { gt: 0 },
      ...(sale === 'plan' ? { classAllowanceSnapshot: { gt: 1 } } : {}),
    },
    orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      subscription: { select: { id: true, state: true } },
    },
  });

type OtherSale = Awaited<ReturnType<typeof otherRealSale>>;

const extraClassesOn = async (
  transaction: Transaction,
  subscriptionId: string,
): Promise<number> => {
  const live = await transaction.allowanceAdjustment.findMany({
    where: { subscriptionId, deletedAt: null },
    select: { classes: true },
  });
  return netAllowanceClasses(live);
};

// Whether a Subscription still holds `classes` extra classes unspent.
const unspentOn = async (
  transaction: Transaction,
  subscriptionId: string,
  classes: number,
) => (await extraClassesOn(transaction, subscriptionId)) >= classes;

const removeAdjustment = async (
  transaction: Transaction,
  context: VoidContext,
  audit: VoidAudit,
  adjustment: {
    id: string;
    subscriptionId: string;
    clientId: string;
    classes: number;
    reason: AllowanceAdjustmentReason;
  },
) => {
  await transaction.allowanceAdjustment.update({
    where: { id: adjustment.id },
    data: { deletedAt: context.now },
  });
  await audit({
    actionCode: 'allowance_adjustment.removed',
    targetType: 'allowance_adjustment',
    targetId: adjustment.id,
    metadata: {
      clientId: adjustment.clientId,
      subscriptionId: adjustment.subscriptionId,
      classes: adjustment.classes,
      reason: adjustment.reason.toLowerCase(),
    },
  });
};

// The extra classes that only hold a class still ahead: this void cancels it,
// so nobody took them.
const heldAhead = (transaction: Transaction, context: VoidContext) =>
  transaction.allowanceAdjustment.findMany({
    where: {
      subscriptionId: context.subscriptionId,
      reason: AllowanceAdjustmentReason.CONSUMPTION,
      deletedAt: null,
      booking: {
        state: BookingState.BOOKED,
        session: { startsAt: { gt: context.now } },
      },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    select: { id: true },
  });

// The gift class lives on the voided Subscription. Not taken, it is removed;
// when another Plan of hers remains, it moves there, never to a single class.
const reverseGift = async (
  transaction: Transaction,
  context: VoidContext,
  audit: VoidAudit,
  other: OtherSale,
) => {
  const gifts = await transaction.allowanceAdjustment.findMany({
    where: {
      subscriptionId: context.subscriptionId,
      reason: AllowanceAdjustmentReason.GIFT_NEW_CLIENT,
      deletedAt: null,
    },
    select: {
      id: true,
      subscriptionId: true,
      clientId: true,
      classes: true,
      reason: true,
    },
  });
  for (const gift of gifts) {
    const ahead = await heldAhead(transaction, context);
    const left = await extraClassesOn(transaction, gift.subscriptionId);
    if (left + ahead.length < gift.classes) continue;
    await transaction.allowanceAdjustment.updateMany({
      where: {
        id: {
          in: ahead
            .slice(0, Math.max(0, gift.classes - left))
            .map(({ id }) => id),
        },
      },
      data: { deletedAt: context.now },
    });
    await removeAdjustment(transaction, context, audit, gift);
    if (other?.subscription?.state !== SubscriptionState.ACTIVE) continue;
    await recordAllowanceAdjustment(transaction, {
      subscriptionId: other.subscription.id,
      clientId: context.clientId,
      classes: gift.classes,
      reason: 'gift_new_client',
      author: { accountId: context.actor.accountId, role: context.actor.role },
      now: context.now,
      correlationId: other.id,
    });
  }
};

// The class this friend earned the host: the one her own sale recorded or,
// when it was owed first, the last on that Plan that no other friend's sale did.
const findRewardOf = async (
  transaction: Transaction,
  friendClientId: string,
  held: { hostClientId: string; subscriptionId: string },
) => {
  const friends = await transaction.clientAcquisition.findMany({
    where: { referrerClientId: held.hostClientId, deletedAt: null },
    select: { clientId: true },
  });
  const bySale = await readRewardsWithoutPass(transaction, [
    friendClientId,
    ...friends.map(({ clientId }) => clientId),
  ]);
  const own = bySale.get(friendClientId);
  if (own !== undefined) return own;
  return transaction.allowanceAdjustment.findFirst({
    where: {
      id: { notIn: [...bySale.values()].map(({ id }) => id) },
      subscriptionId: held.subscriptionId,
      clientId: held.hostClientId,
      reason: AllowanceAdjustmentReason.INVITE_CONVERTED,
      deletedAt: null,
    },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      subscriptionId: true,
      clientId: true,
      classes: true,
      reason: true,
    },
  });
};

// The voided sale was the friend's: the host's reward goes, unless she
// already spent it or the friend still has another real sale.
const reverseFriendReward = async (
  transaction: Transaction,
  context: VoidContext,
  audit: VoidAudit,
  other: OtherSale,
) => {
  if (other !== null) return;
  const pass = await transaction.guestPass.findFirst({
    where: { friendClientId: context.clientId, deletedAt: null },
    select: {
      id: true,
      hostClientId: true,
      rewardOwed: true,
      rewardedAt: true,
      rewardSubscriptionId: true,
    },
  });
  if (pass === null) {
    // She bought before her free class opened (booking ADR-0021).
    const reward = (
      await readRewardsWithoutPass(transaction, [context.clientId])
    ).get(context.clientId);
    if (
      reward !== undefined &&
      (await unspentOn(transaction, reward.subscriptionId, reward.classes))
    ) {
      await removeAdjustment(transaction, context, audit, reward);
    }
    return;
  }
  if (pass.rewardedAt !== null && pass.rewardSubscriptionId !== null) {
    const reward = await findRewardOf(transaction, context.clientId, {
      hostClientId: pass.hostClientId,
      subscriptionId: pass.rewardSubscriptionId,
    });
    if (
      reward === null ||
      !(await unspentOn(transaction, reward.subscriptionId, reward.classes))
    ) {
      return;
    }
    await removeAdjustment(transaction, context, audit, reward);
    // The friend's next real Plan may earn the host her class again.
    await transaction.guestPass.update({
      where: { id: pass.id },
      data: { rewardedAt: null, rewardSubscriptionId: null, rewardOwed: false },
    });
    return;
  }
  if (!pass.rewardOwed) return;
  await transaction.guestPass.update({
    where: { id: pass.id },
    data: { rewardOwed: false },
  });
  await audit({
    actionCode: 'guest_pass.reward_withdrawn',
    targetType: 'guest_pass',
    targetId: pass.id,
    metadata: { clientId: context.clientId },
  });
};

// The voided sale was the host's own, and her friend's reward sat on it:
// the friend earned it, so it is owed to the host's next Plan again.
const reowe = async (
  transaction: Transaction,
  context: VoidContext,
  audit: VoidAudit,
) => {
  const passes = await transaction.guestPass.findMany({
    where: {
      hostClientId: context.clientId,
      rewardSubscriptionId: context.subscriptionId,
      deletedAt: null,
    },
    select: { id: true },
  });
  const rewards = await transaction.allowanceAdjustment.findMany({
    where: {
      subscriptionId: context.subscriptionId,
      reason: AllowanceAdjustmentReason.INVITE_CONVERTED,
      deletedAt: null,
    },
    select: {
      id: true,
      subscriptionId: true,
      clientId: true,
      classes: true,
      reason: true,
    },
  });
  for (const [index, pass] of passes.entries()) {
    const reward = rewards[index];
    if (
      reward === undefined ||
      !(await unspentOn(transaction, reward.subscriptionId, reward.classes))
    ) {
      continue;
    }
    await removeAdjustment(transaction, context, audit, reward);
    await transaction.guestPass.update({
      where: { id: pass.id },
      data: { rewardedAt: null, rewardSubscriptionId: null, rewardOwed: true },
    });
    await audit({
      actionCode: 'guest_pass.reward_owed_again',
      targetType: 'guest_pass',
      targetId: pass.id,
      metadata: { clientId: context.clientId },
    });
  }
};

// FIX-064: campaign classes the voided Plan collected while owed are owed
// to her next Plan again, if not yet used. A campaign granted straight onto
// the voided Plan has no owed row and stays with it, like a courtesy.
const reoweCampaignClasses = async (
  transaction: Transaction,
  context: VoidContext,
  audit: VoidAudit,
) => {
  const collected = await transaction.owedCampaignClass.findMany({
    where: {
      clientId: context.clientId,
      deletedAt: null,
      allowanceAdjustment: {
        subscriptionId: context.subscriptionId,
        deletedAt: null,
      },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: {
      id: true,
      allowanceAdjustment: {
        select: {
          id: true,
          subscriptionId: true,
          clientId: true,
          classes: true,
          reason: true,
        },
      },
    },
  });
  for (const row of collected) {
    const adjustment = row.allowanceAdjustment;
    if (
      adjustment === null ||
      !(await unspentOn(
        transaction,
        adjustment.subscriptionId,
        adjustment.classes,
      ))
    ) {
      continue;
    }
    await removeAdjustment(transaction, context, audit, adjustment);
    await transaction.owedCampaignClass.update({
      where: { id: row.id },
      data: { collectedAt: null, allowanceAdjustmentId: null },
    });
    await audit({
      actionCode: 'campaign_class.owed_again',
      targetType: 'owed_campaign_class',
      targetId: row.id,
      metadata: { clientId: context.clientId },
    });
  }
};

// Owner decision 3: the gift class and the invite reward the sale earned,
// if not yet used.
export const reverseRewards = async (
  transaction: Transaction,
  context: VoidContext,
  audit: VoidAudit,
  other: OtherSale,
  otherPlan: OtherSale,
): Promise<void> => {
  await reverseGift(transaction, context, audit, otherPlan);
  await reverseFriendReward(transaction, context, audit, other);
  await reowe(transaction, context, audit);
  await reoweCampaignClasses(transaction, context, audit);
};
