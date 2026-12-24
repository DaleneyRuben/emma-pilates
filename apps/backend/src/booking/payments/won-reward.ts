import type { Prisma } from '../../generated/prisma/client';
import { standingPlanWhere } from './gift-class-history';
import { readReturnedTo, readRewardsWithoutPass } from './reward-without-pass';

type Reader = Pick<
  Prisma.TransactionClient,
  'client' | 'payment' | 'auditRecord' | 'allowanceAdjustment'
>;

/**
 * Owner, 2026-12-24 (R22, booking ADR-0021): every friend who uses the code of
 * a Client, activates her account and buys her first Plan wins that Client a
 * class, whether or not she got a free one, and whichever came last: the code
 * the desk adds, the account or the sale. It stays won if the friend closes
 * her account later.
 */
export const friendWonWhere = {
  account: { activatedAt: { not: null } },
  payments: { some: standingPlanWhere },
} satisfies Prisma.ClientWhereInput;

export type WonReward = {
  /** Whose class it is, whatever code the friend has now. */
  hostClientId: string;
  /** The sale that won it, or null when it was voided and the class used. */
  saleId: string | null;
  /** Null while it is owed to the host's next Plan. */
  grantedAt: Date | null;
};

/**
 * The class that each of these friends won, for those with no Guest Pass to
 * hold it. The work that gives it and the lists that show it all read it here.
 */
export const readWonRewards = async (
  reader: Reader,
  friendClientIds: readonly string[],
): Promise<Map<string, WonReward>> => {
  if (friendClientIds.length === 0) return new Map();
  const [given, returned, friends] = await Promise.all([
    readRewardsWithoutPass(reader, friendClientIds),
    readReturnedTo(reader, friendClientIds),
    reader.client.findMany({
      where: {
        ...friendWonWhere,
        id: { in: [...friendClientIds] },
        guestPassesReceived: { none: { deletedAt: null } },
      },
      select: {
        id: true,
        acquisitions: {
          where: { deletedAt: null },
          select: { referrerClientId: true },
          take: 1,
        },
        payments: {
          where: standingPlanWhere,
          orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
          select: { id: true },
          take: 1,
        },
      },
    }),
  ]);
  const saleOf = new Map(friends.map(({ id, payments }) => [id, payments[0]]));
  const won = new Map<string, WonReward>();
  for (const [friend, { clientId, createdAt }] of given) {
    won.set(friend, {
      hostClientId: clientId,
      saleId: saleOf.get(friend)?.id ?? null,
      grantedAt: createdAt,
    });
  }
  const owed = friends.flatMap(({ id, acquisitions, payments }) => {
    const hostClientId =
      returned.get(id) ?? acquisitions[0]?.referrerClientId ?? null;
    return won.has(id) || hostClientId === null
      ? []
      : [{ id, hostClientId, saleId: payments[0].id }];
  });
  const hosts = await reader.client.findMany({
    where: {
      id: { in: owed.map(({ hostClientId }) => hostClientId) },
      deletedAt: null,
    },
    select: { id: true },
  });
  const open = new Set(hosts.map(({ id }) => id));
  for (const { id, hostClientId, saleId } of owed) {
    if (open.has(hostClientId)) {
      won.set(id, { hostClientId, saleId, grantedAt: null });
    }
  }
  return won;
};
