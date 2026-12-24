import type { PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { sweepEach } from '../../jobs/sweep-each';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { standingPlanWhere } from './gift-class-history';
import { grantRewardWithoutPass } from './grant-invite-reward';
import { readRewardsWithoutPass } from './reward-without-pass';

/**
 * Booking ADR-0021 (owner, 2026-12-23): the host earns her class once her
 * friend has bought and has activated her account, in either order. Reception
 * may charge the friend first, so what the sale could not give is given here,
 * every hour. It answers to what is written, whichever came last and however
 * they crossed, and a class given is found again: running twice changes
 * nothing.
 */
export const createHostRewardJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => {
  const reward = (friendClientId: string, accountId: string) =>
    retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const sale = await transaction.payment.findFirst({
            where: { ...standingPlanWhere, clientId: friendClientId },
            orderBy: [{ decidedAt: 'asc' }, { id: 'asc' }],
            select: { id: true },
          });
          const passes = await transaction.guestPass.count({
            where: { friendClientId, deletedAt: null },
          });
          if (sale === null || passes > 0) return false;
          return grantRewardWithoutPass(transaction, {
            friendClientId,
            author: { accountId, role: null },
            now: now(),
            correlationId: sale.id,
            recordNotification,
          });
        },
        { isolationLevel: 'Serializable' },
      ),
    );

  return {
    execute: async (): Promise<{ rewarded: number }> => {
      const friends = await prisma.clientAcquisition.findMany({
        where: {
          deletedAt: null,
          referrerClient: { deletedAt: null },
          client: {
            deletedAt: null,
            guestPassesReceived: { none: { deletedAt: null } },
            account: { activatedAt: { not: null }, deletedAt: null },
            payments: { some: standingPlanWhere },
          },
        },
        orderBy: { clientId: 'asc' },
        select: {
          clientId: true,
          client: { select: { account: { select: { id: true } } } },
        },
      });
      const given = await readRewardsWithoutPass(
        prisma,
        friends.map(({ clientId }) => clientId),
      );
      let rewarded = 0;
      await sweepEach(
        'host_rewards_without_pass',
        friends.filter(({ clientId }) => !given.has(clientId)),
        ({ clientId }) => clientId,
        async ({ clientId, client }) => {
          if (client.account === null) return;
          if (await reward(clientId, client.account.id)) rewarded += 1;
        },
      );
      return { rewarded };
    },
  };
};
