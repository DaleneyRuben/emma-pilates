import type { PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { sweepEach } from '../../jobs/sweep-each';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { grantRewardWithoutPass } from './grant-invite-reward';
import { readFriendsOfReturned } from './reward-without-pass';
import { friendWonWhere, readWonRewards } from './won-reward';

/**
 * Booking ADR-0021 (owner, 2026-12-23): the host wins her class once her
 * friend has bought and has activated her account, in any order. Reception
 * may charge the friend first or add the code later, and the host may have no
 * Plan yet, so what the sale could not give is given here, every hour. It
 * answers to what is written, whichever came last and however they crossed,
 * and a class given is found again: running twice changes nothing.
 */
export const createHostRewardJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => {
  const reward = (friendClientId: string) =>
    retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const passes = await transaction.guestPass.count({
            where: { friendClientId, deletedAt: null },
          });
          const account = await transaction.account.findFirst({
            where: { clientId: friendClientId },
            select: { id: true },
          });
          if (passes > 0 || account === null) return false;
          return grantRewardWithoutPass(transaction, {
            friendClientId,
            author: { accountId: account.id, role: null },
            now: now(),
            recordNotification,
          });
        },
        { isolationLevel: 'Serializable' },
      ),
    );

  return {
    execute: async (): Promise<{ rewarded: number }> => {
      const returned = await readFriendsOfReturned(prisma);
      const bought = await prisma.client.findMany({
        where: {
          ...friendWonWhere,
          guestPassesReceived: { none: { deletedAt: null } },
          OR: [
            {
              acquisitions: {
                some: { deletedAt: null, referrerClientId: { not: null } },
              },
            },
            { id: { in: returned } },
          ],
        },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      const won = await readWonRewards(
        prisma,
        bought.map(({ id }) => id),
      );
      let rewarded = 0;
      await sweepEach(
        'host_rewards_without_pass',
        [...won].flatMap(([friend, { grantedAt }]) =>
          grantedAt === null ? [friend] : [],
        ),
        (friend) => friend,
        async (friend) => {
          if (await reward(friend)) rewarded += 1;
        },
      );
      return { rewarded };
    },
  };
};
