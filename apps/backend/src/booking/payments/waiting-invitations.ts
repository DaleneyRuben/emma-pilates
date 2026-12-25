import type { Prisma } from '../../generated/prisma/client';
import { PaymentState, SubscriptionState } from '../../generated/prisma/client';
import { readCodesAddedAt, type CodeAddedReader } from './code-added-at';
import { everPaidPlanWhere } from './host-paid-plan';
import { realPaymentWhere } from './gift-class-history';
import { readInviteLimits } from './invite-limits';
import {
  decideWaitingInvitations,
  stillWaits,
  type WaitingInvitation,
} from './waiting-invitation-decision';

type Reader = CodeAddedReader &
  Pick<
    Prisma.TransactionClient,
    'subscription' | 'guestPass' | 'clientAcquisition' | 'studioSettingsVersion'
  >;

const salesSelect = {
  where: {
    ...realPaymentWhere,
    state: { in: [PaymentState.CONFIRMED, PaymentState.VOIDED] },
  },
  select: { decidedAt: true, voidedAt: true },
} satisfies Prisma.Client$paymentsArgs;

const salesOf = (
  payments: readonly { decidedAt: Date | null; voidedAt: Date | null }[],
) =>
  payments.flatMap(({ decidedAt, voidedAt }) =>
    decidedAt === null ? [] : [{ boughtAt: decidedAt, voidedAt }],
  );

/**
 * The friends of a host whose free class waits at that moment for the first
 * day of her Plan. Each one holds a free class of the month she registered in.
 */
export const readWaitingInvitations = async (
  reader: Reader,
  hostClientId: string,
  moment: Date,
): Promise<WaitingInvitation[]> => {
  const plans = await reader.subscription.findMany({
    where: { ...everPaidPlanWhere, clientId: hostClientId },
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: { startsOn: true, endsOn: true, activatedAt: true, state: true },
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
        select: {
          account: { select: { id: true, activatedAt: true } },
          payments: salesSelect,
        },
      },
    },
  });
  if (friends.length === 0) return [];
  const passes = await reader.guestPass.findMany({
    where: { hostClientId, deletedAt: null },
    select: {
      friendClientId: true,
      createdAt: true,
      courtesySubscription: { select: { activatedAt: true } },
      friend: { select: { payments: salesSelect } },
    },
  });
  const codesAddedAt = await readCodesAddedAt(reader, hostClientId, [
    ...friends.map(({ clientId }) => clientId),
    ...passes.map(({ friendClientId }) => friendClientId),
  ]);
  return decideWaitingInvitations({
    plans: plans.map(({ state, ...plan }) => ({
      ...plan,
      over: state !== SubscriptionState.ACTIVE,
    })),
    passes: passes.map(
      ({ friendClientId, createdAt, courtesySubscription, friend }) => ({
        registeredAt: createdAt,
        codesAddedAt: codesAddedAt.get(friendClientId),
        openedAt: courtesySubscription.activatedAt,
        sales: salesOf(friend.payments),
      }),
    ),
    friends: friends.flatMap(({ clientId, client }) =>
      client.account?.activatedAt == null
        ? []
        : [
            {
              friendClientId: clientId,
              registeredAt: client.account.activatedAt,
              codesAddedAt: codesAddedAt.get(clientId),
              accountId: client.account.id,
              sales: salesOf(client.payments),
            },
          ],
    ),
    limits: await readInviteLimits(reader),
  }).filter((invitation) => stillWaits(invitation, moment));
};
