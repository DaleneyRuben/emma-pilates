import type { Prisma } from '../../generated/prisma/client';
import { paidPlanWhere } from './host-paid-plan';
import {
  decideWaitingInvitations,
  type WaitingInvitation,
} from './waiting-invitation-decision';

type Reader = Pick<
  Prisma.TransactionClient,
  'subscription' | 'guestPass' | 'clientAcquisition' | 'studioSettingsVersion'
>;

/** The friends of a host who wait for her Plan's first day. */
export const readWaitingInvitations = async (
  reader: Reader,
  hostClientId: string,
): Promise<WaitingInvitation[]> => {
  const plans = await reader.subscription.findMany({
    where: { ...paidPlanWhere, clientId: hostClientId },
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: { startsOn: true, endsOn: true, activatedAt: true },
  });
  if (plans.length === 0) return [];
  const friends = await reader.clientAcquisition.findMany({
    where: {
      referrerClientId: hostClientId,
      deletedAt: null,
      client: {
        guestPassesReceived: { none: { deletedAt: null } },
        account: { activatedAt: { not: null }, deletedAt: null },
      },
    },
    select: {
      clientId: true,
      client: {
        select: { account: { select: { id: true, activatedAt: true } } },
      },
    },
  });
  if (friends.length === 0) return [];
  const passes = await reader.guestPass.findMany({
    where: { hostClientId, deletedAt: null },
    select: { createdAt: true },
  });
  const settings = await reader.studioSettingsVersion.findFirstOrThrow({
    orderBy: { version: 'desc' },
    select: { invitesPerHostPerMonth: true },
  });
  return decideWaitingInvitations({
    plans,
    passes: passes.map(({ createdAt }) => createdAt),
    friends: friends.flatMap(({ clientId, client }) =>
      client.account?.activatedAt == null
        ? []
        : [
            {
              friendClientId: clientId,
              registeredAt: client.account.activatedAt,
              accountId: client.account.id,
            },
          ],
    ),
    invitesPerMonth: settings.invitesPerHostPerMonth,
  });
};
