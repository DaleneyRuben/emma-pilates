import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { sweepEach } from '../../jobs/sweep-each';
import { boliviaDate } from '../../time/bolivia-time';
import { hasEarlierRealPayment } from './gift-class-history';
import { paidPlanWhere } from './host-paid-plan';
import { openGuestPass } from './open-guest-pass';
import { readWaitingInvitations } from './waiting-invitations';

// Her transfer waits for the review, or her purchase is open. A class booked
// with the pass could stop that sale from being confirmed. The next pass of
// the job opens hers if it comes to nothing.
const isBuying = async (
  transaction: Prisma.TransactionClient,
  clientId: string,
): Promise<boolean> =>
  (await transaction.payment.count({
    where: { clientId, kind: 'PLAN', state: 'PENDING' },
  })) > 0 ||
  (await transaction.purchaseIntent.count({
    where: { clientId, state: 'OPEN' },
  })) > 0;

/**
 * Booking ADR-0021: opens the free class of each friend who registered before
 * her host's Plan started, on that Plan's first day. A friend who bought, or
 * who has any Plan that day, gets none. A pass once opened is found again, so
 * running it twice changes nothing.
 */
export const createWaitingGuestPassJob = (
  prisma: PrismaClient,
  now: () => Date,
) => {
  const open = (hostClientId: string, friendClientId: string) =>
    retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const at = now();
          const today = boliviaDate(at);
          const invitation = (
            await readWaitingInvitations(transaction, hostClientId)
          ).find((waiting) => waiting.friendClientId === friendClientId);
          if (
            invitation === undefined ||
            invitation.opensOn > today ||
            invitation.hostPlanEndsOn < today ||
            (await hasEarlierRealPayment(transaction, {
              clientId: friendClientId,
            })) ||
            (await transaction.subscription.findFirst({
              where: {
                clientId: friendClientId,
                state: 'ACTIVE',
                endsOn: { gte: today },
              },
              select: { id: true },
            })) !== null ||
            (await isBuying(transaction, friendClientId))
          ) {
            return false;
          }
          await openGuestPass(transaction, {
            hostClientId,
            friendClientId,
            authorAccountId: invitation.accountId,
            now: at,
            registeredAt: invitation.registeredAt,
          });
          return true;
        },
        { isolationLevel: 'Serializable' },
      ),
    );

  return {
    execute: async (): Promise<{ opened: number }> => {
      const today = boliviaDate(now());
      const hosts = await prisma.client.findMany({
        where: {
          deletedAt: null,
          subscriptions: {
            some: {
              ...paidPlanWhere,
              startsOn: { lte: today },
              endsOn: { gte: today },
            },
          },
          acquisitionsReferred: {
            some: {
              deletedAt: null,
              client: { guestPassesReceived: { none: { deletedAt: null } } },
            },
          },
        },
        orderBy: { id: 'asc' },
        select: { id: true },
      });
      let opened = 0;
      await sweepEach(
        'waiting_guest_passes',
        hosts,
        ({ id }) => id,
        async ({ id }) => {
          for (const waiting of await readWaitingInvitations(prisma, id)) {
            if (waiting.opensOn > today) continue;
            if (await open(id, waiting.friendClientId)) opened += 1;
          }
        },
      );
      return { opened };
    },
  };
};
