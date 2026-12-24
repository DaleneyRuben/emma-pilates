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

// Every reward these friends won for a host with a sale of theirs, by friend.
const readWonBySale = async (
  reader: Reader,
  friendClientIds: readonly string[],
  where: Prisma.AllowanceAdjustmentWhereInput,
): Promise<Map<string, RewardWithoutPass>> => {
  const found = new Map<string, RewardWithoutPass>();
  if (friendClientIds.length === 0) return found;
  const payments = await reader.payment.findMany({
    where: { clientId: { in: [...friendClientIds] } },
    select: { id: true, clientId: true },
  });
  if (payments.length === 0) return found;
  const friendOf = new Map(payments.map(({ id, clientId }) => [id, clientId]));
  const records = await reader.auditRecord.findMany({
    where: {
      correlationId: { in: [...friendOf.keys()] },
      actionCode: 'allowance_adjustment.recorded',
      metadata: { path: ['reason'], equals: 'invite_converted' },
    },
    select: { correlationId: true, targetId: true },
  });
  const saleOf = new Map(
    records.map(({ correlationId, targetId }) => [targetId, correlationId]),
  );
  const rewards = await reader.allowanceAdjustment.findMany({
    where: {
      ...where,
      id: { in: records.flatMap(({ targetId }) => targetId ?? []) },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      subscriptionId: true,
      clientId: true,
      classes: true,
      reason: true,
      createdAt: true,
    },
  });
  for (const reward of rewards) {
    const friend = friendOf.get(saleOf.get(reward.id) ?? '');
    // Her own sale can also bring her a class she was owed as a host.
    if (friend !== undefined && reward.clientId !== friend) {
      found.set(friend, reward);
    }
  }
  return found;
};

/**
 * Booking ADR-0021: the class a host won from a friend who had no free class.
 * There is no Guest Pass to hold it, so it is found by the sale that earned
 * it, which its audit record names. Answers the live one of each friend.
 */
export const readRewardsWithoutPass = (
  reader: Reader,
  friendClientIds: readonly string[],
) => readWonBySale(reader, friendClientIds, { deletedAt: null });

/** A class taken off a Plan of the host that was voided: it is hers still. */
const returnedWhere = {
  reason: 'INVITE_CONVERTED',
  deletedAt: { not: null },
  subscription: { endedByVoid: true },
} satisfies Prisma.AllowanceAdjustmentWhereInput;

/**
 * Whose the class of this friend is when a void gave it back, whatever the
 * desk did since with the code she used.
 */
export const readReturnedTo = async (
  reader: Reader,
  friendClientId: string,
): Promise<string | null> =>
  (await readWonBySale(reader, [friendClientId], returnedWhere)).get(
    friendClientId,
  )?.clientId ?? null;

/** The friends behind every class a void gave back. */
export const readFriendsOfReturned = async (
  reader: Reader,
): Promise<string[]> => {
  const returned = await reader.allowanceAdjustment.findMany({
    where: returnedWhere,
    select: { id: true, clientId: true },
  });
  return [...(await readFriendsOfRewards(reader, returned)).values()];
};

/**
 * The other way round: whose sale won each class. One the host collected with
 * her own sale names nobody.
 */
export const readFriendsOfRewards = async (
  reader: Reader,
  rewards: readonly { id: string; clientId: string }[],
): Promise<Map<string, string>> => {
  if (rewards.length === 0) return new Map();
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
  const buyerOf = new Map(sales.map(({ id, clientId }) => [id, clientId]));
  const saleOf = new Map(
    records.map(({ correlationId, targetId }) => [targetId, correlationId]),
  );
  return new Map(
    rewards.flatMap(({ id, clientId }) => {
      const friend = buyerOf.get(saleOf.get(id) ?? '');
      return friend === undefined || friend === clientId
        ? []
        : [[id, friend] as const];
    }),
  );
};
