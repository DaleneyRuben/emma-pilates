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
};

/**
 * Booking ADR-0020: the class a host earned from a friend who bought before
 * her free class opened. She has no Guest Pass to hold it, so it is found by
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
