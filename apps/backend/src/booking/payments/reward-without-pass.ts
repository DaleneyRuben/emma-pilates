import type {
  AllowanceAdjustmentReason,
  Prisma,
} from '../../generated/prisma/client';
import { standingPlanWhere } from './gift-class-history';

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
  deletedAt: Date | null;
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
      deletedAt: true,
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

/** A class taken off a Plan of the host that was voided. */
const returnedWhere = {
  reason: 'INVITE_CONVERTED',
  deletedAt: { not: null },
  subscription: { endedByVoid: true },
} satisfies Prisma.AllowanceAdjustmentWhereInput;

/**
 * The host whose class each friend's was when a void gave it back, whatever
 * the desk did since with the code she used. It is hers while the friend has
 * had a Plan all along: a void of the friend's own sale takes it for good.
 */
export const readReturnedTo = async (
  reader: Reader,
  friendClientIds: readonly string[],
): Promise<Map<string, string>> => {
  const returned = await readWonBySale(reader, friendClientIds, returnedWhere);
  if (returned.size === 0) return new Map();
  const sales = await reader.payment.findMany({
    where: {
      ...standingPlanWhere,
      state: { in: ['CONFIRMED', 'VOIDED'] },
      clientId: { in: [...returned.keys()] },
    },
    orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
    select: { clientId: true, decidedAt: true, voidedAt: true },
  });
  const hadPlanSince = (friendClientId: string, removedAt: Date): boolean => {
    let since = removedAt;
    for (const { clientId, decidedAt, voidedAt } of sales) {
      if (clientId !== friendClientId || decidedAt === null) continue;
      if (decidedAt > since) return false;
      if (voidedAt === null) return true;
      if (voidedAt > since) since = voidedAt;
    }
    return false;
  };
  return new Map(
    [...returned].flatMap(([friend, { clientId, deletedAt }]) =>
      deletedAt !== null && hadPlanSince(friend, deletedAt)
        ? [[friend, clientId] as const]
        : [],
    ),
  );
};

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
