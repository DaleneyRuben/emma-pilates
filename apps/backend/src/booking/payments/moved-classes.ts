import type { Prisma } from '../../generated/prisma/client';
import {
  AllowanceAdjustmentReason,
  AuditActorKind,
  AuditOutcome,
} from '../../generated/prisma/client';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { readFriendsOfRewards } from './reward-without-pass';

type Transaction = Prisma.TransactionClient;

export type ClassMove = {
  clientId: string;
  paymentId: string;
  /** Who the classes that move are written under. */
  actor: AuditActor;
  /** The worker moved them: the audit names nobody. */
  byWorker?: true;
  now: Date;
};

export type Grant = {
  id: string;
  classes: number;
  reason: AllowanceAdjustmentReason;
};

/** What the move wrote, which is all a void needs to undo it. */
export type MovedClasses = {
  toSubscriptionId: string;
  /** The returned classes of the old Plan, as one extra grant on the new. */
  baseGrantId: string | null;
  /** Whole grants, which keep their row and so their origin. */
  grantIds: string[];
  /** The part left of a grant she had begun to use. */
  splitGrantIds: string[];
  bookingIds: string[];
  /** Those among them that a class of the old Plan's allowance paid for. */
  paidByBase: string[];
};

/**
 * Part of a grant changes Plan: less on one, more on the other. A Client has
 * one live gift, so its part travels as a returned class.
 */
export const movePart = async (
  transaction: Transaction,
  move: ClassMove,
  input: { from: string; to: string; grant: Grant; classes: number },
): Promise<string> => {
  const row = {
    clientId: move.clientId,
    reason:
      input.grant.reason === AllowanceAdjustmentReason.GIFT_NEW_CLIENT
        ? AllowanceAdjustmentReason.CLASS_RETURN
        : input.grant.reason,
    authorAccountId: move.actor.accountId,
    createdAt: move.now,
  };
  await transaction.allowanceAdjustment.create({
    data: { ...row, subscriptionId: input.from, classes: -input.classes },
  });
  const { id } = await transaction.allowanceAdjustment.create({
    data: { ...row, subscriptionId: input.to, classes: input.classes },
    select: { id: true },
  });
  return id;
};

/**
 * A class won by an invitation is also named by its Guest Pass, which a void
 * reads: the pass follows it to the Plan that holds it.
 */
export const moveRewardedPasses = async (
  transaction: Transaction,
  input: { from: string; to: string; grants: readonly Grant[] },
): Promise<void> => {
  const rewards = input.grants.filter(
    ({ reason }) => reason === AllowanceAdjustmentReason.INVITE_CONVERTED,
  );
  if (rewards.length === 0) return;
  const passes = await transaction.guestPass.findMany({
    where: { rewardSubscriptionId: input.from, deletedAt: null },
    orderBy: [{ rewardedAt: 'desc' }, { id: 'desc' }],
    select: { id: true, friendClientId: true },
  });
  const { clientId } = await transaction.subscription.findUniqueOrThrow({
    where: { id: input.from },
    select: { clientId: true },
  });
  // Every class of an invitation that was on that Plan, moved or not.
  const friendOf = await readFriendsOfRewards(
    transaction,
    await transaction.allowanceAdjustment.findMany({
      where: {
        OR: [
          { id: { in: rewards.map(({ id }) => id) } },
          { subscriptionId: input.from },
        ],
        clientId,
        reason: AllowanceAdjustmentReason.INVITE_CONVERTED,
        deletedAt: null,
      },
      select: { id: true, clientId: true },
    }),
  );
  const named = new Set(friendOf.values());
  const moved = new Set(rewards.map(({ id }) => friendOf.get(id)));
  let unnamed = rewards.filter(({ id }) => !friendOf.has(id)).length;
  const follow = passes.filter(({ friendClientId }) => {
    if (named.has(friendClientId)) return moved.has(friendClientId);
    unnamed -= 1;
    return unnamed >= 0;
  });
  await transaction.guestPass.updateMany({
    where: { id: { in: follow.map(({ id }) => id) } },
    data: { rewardSubscriptionId: input.to },
  });
};

export const auditClassMove = (
  transaction: Transaction,
  move: ClassMove,
  record: {
    actionCode: string;
    subscriptionId: string;
    metadata: Prisma.InputJsonObject;
  },
) =>
  transaction.auditRecord.create({
    data: {
      actionCode: record.actionCode,
      outcome: AuditOutcome.SUCCEEDED,
      ...(move.byWorker === true
        ? { actorKind: AuditActorKind.WORKER }
        : {
            actorKind: AuditActorKind.ACCOUNT,
            actorAccountId: move.actor.accountId,
            actorRole: move.actor.role,
            impersonationId: move.actor.impersonationId,
          }),
      targetType: 'subscription',
      targetId: record.subscriptionId,
      correlationId: move.paymentId,
      occurredAt: move.now,
      metadata: {
        clientId: move.clientId,
        ...record.metadata,
        paymentId: move.paymentId,
      },
    },
  });
