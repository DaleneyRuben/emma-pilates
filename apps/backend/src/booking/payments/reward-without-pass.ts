import type {
  AllowanceAdjustmentReason,
  Prisma,
} from '../../generated/prisma/client';

type Reader = Pick<
  Prisma.TransactionClient,
  'payment' | 'auditRecord' | 'allowanceAdjustment'
>;

export type RewardWithoutPass = {
  id: string;
  subscriptionId: string;
  clientId: string;
  classes: number;
  reason: AllowanceAdjustmentReason;
  createdAt: Date;
};

/**
 * Booking ADR-0021: the class a host won from a friend who had no free class.
 * There is no Guest Pass to hold it, so it is found by
 * the sale that earned it, which its audit record names. Answers the live one
 * of each friend.
 */
export const readRewardsWithoutPass = async (
  reader: Reader,
  friendClientIds: readonly string[],
): Promise<Map<string, RewardWithoutPass>> => {
  const found = new Map<string, RewardWithoutPass>();
  if (friendClientIds.length === 0) return found;
  const payments = await reader.payment.findMany({
    where: { clientId: { in: [...friendClientIds] } },
    select: { id: true, clientId: true },
  });
  if (payments.length === 0) return found;
  const records = await reader.auditRecord.findMany({
    where: {
      correlationId: { in: payments.map(({ id }) => id) },
      actionCode: 'allowance_adjustment.recorded',
      metadata: { path: ['reason'], equals: 'invite_converted' },
    },
    select: { correlationId: true, targetId: true },
  });
  const rewards = await reader.allowanceAdjustment.findMany({
    where: {
      id: { in: records.flatMap(({ targetId }) => targetId ?? []) },
      deletedAt: null,
    },
    select: {
      id: true,
      subscriptionId: true,
      clientId: true,
      classes: true,
      reason: true,
      createdAt: true,
    },
  });
  for (const { correlationId, targetId } of records) {
    const friend = payments.find(({ id }) => id === correlationId)?.clientId;
    const reward = rewards.find(({ id }) => id === targetId);
    // Her own sale can also bring her a class she was owed as a host.
    if (
      friend !== undefined &&
      reward !== undefined &&
      reward.clientId !== friend
    ) {
      found.set(friend, reward);
    }
  }
  return found;
};

/**
 * The other way round: whose sale won each class. One the host collected with
 * her own sale names nobody.
 */
export const readFriendsOfRewards = async (
  reader: Reader,
  rewards: readonly { id: string; clientId: string }[],
): Promise<Map<string, string>> => {
  const records = await reader.auditRecord.findMany({
    where: {
      targetId: { in: rewards.map(({ id }) => id) },
      actionCode: 'allowance_adjustment.recorded',
    },
    select: { correlationId: true, targetId: true },
  });
  const sales = await reader.payment.findMany({
    where: { id: { in: records.map(({ correlationId }) => correlationId) } },
    select: { id: true, clientId: true },
  });
  return new Map(
    rewards.flatMap(({ id, clientId }) => {
      const sale = records.find(({ targetId }) => targetId === id);
      const friend = sales.find(({ id }) => id === sale?.correlationId);
      return friend === undefined || friend.clientId === clientId
        ? []
        : [[id, friend.clientId] as const];
    }),
  );
};
