import type { Prisma } from '../../generated/prisma/client';
import { everPaidPlanWhere, hasPaidPlan } from '../payments/host-paid-plan';
import { readMonthlyInvites } from '../payments/monthly-invites';
import { readWaitingInvitations } from '../payments/waiting-invitations';
import { boliviaDate } from '../../time/bolivia-time';

type Reader = Pick<
  Prisma.TransactionClient,
  | 'account'
  | 'clientAcquisition'
  | 'guestPass'
  | 'studioSettingsVersion'
  | 'subscription'
>;

const firstName = (name: string): string => name.trim().split(/\s+/)[0] ?? '';

/** The Client whose code she gave, when no Guest Pass was opened for her. */
const hostWithoutPass = async (
  prisma: Pick<Reader, 'clientAcquisition' | 'guestPass'>,
  clientId: string,
) => {
  const acquisition = await prisma.clientAcquisition.findFirst({
    where: { clientId, deletedAt: null, referrerClientId: { not: null } },
    select: {
      referrerClient: { select: { id: true, name: true, deletedAt: true } },
    },
  });
  const host = acquisition?.referrerClient ?? null;
  if (host === null || host.deletedAt !== null) return null;
  const passes = await prisma.guestPass.count({
    where: { friendClientId: clientId },
  });
  return passes > 0 ? null : host;
};

/**
 * Walkthrough n.º 22 (C02j): she registered with a Client's code, no Guest
 * Pass was ever opened for her, and that host still has no paid Plan,
 * so the code was not active. Read when she has never had a Plan;
 * nothing is stored, so once the host pays the notice goes away.
 */
export const readInactiveInvite = async (
  prisma: Pick<Reader, 'clientAcquisition' | 'guestPass' | 'subscription'>,
  clientId: string,
  now: Date,
): Promise<{ hostFirstName: string } | null> => {
  const host = await hostWithoutPass(prisma, clientId);
  if (host === null || (await hasPaidPlan(prisma, host.id, now))) return null;
  return { hostFirstName: firstName(host.name) };
};

// Two friends who verify at once wait for each other, and the one who got the
// place may carry the later time.
const atOnceMilliseconds = 60_000;

export type InviteWithoutClass = {
  hostFirstName: string;
  reason: 'monthly_limit';
  /** The civil day in La Paz, whose month had no free class left. */
  registeredOn: string;
};

/**
 * R22 (owner, 2026-12-24): her host had a paid Plan the day she registered,
 * and other friends already held every free class of that month. Read when she
 * has never had a Plan. It is about that day, so another month or another
 * number of friends does not change it. Nothing is stored, so a later change
 * of the host's Plan can take the reason away, never the class.
 */
export const readInviteWithoutClass = async (
  prisma: Reader,
  clientId: string,
): Promise<InviteWithoutClass | null> => {
  const host = await hostWithoutPass(prisma, clientId);
  if (host === null) return null;
  const account = await prisma.account.findFirst({
    where: { clientId, deletedAt: null },
    select: { activatedAt: true },
  });
  const registeredAt = account?.activatedAt ?? null;
  if (registeredAt === null) return null;
  const hostPlan = await prisma.subscription.findFirst({
    where: {
      ...everPaidPlanWhere,
      clientId: host.id,
      activatedAt: { lte: registeredAt },
      endsOn: { gte: boliviaDate(registeredAt) },
    },
    select: { id: true },
  });
  if (hostPlan === null) return null;
  const waiting = await readWaitingInvitations(prisma, host.id, registeredAt);
  if (waiting.some(({ friendClientId }) => friendClientId === clientId)) {
    return null;
  }
  const { left } = await readMonthlyInvites(prisma, {
    hostClientId: host.id,
    at: registeredAt,
    friendClientId: clientId,
    until: new Date(registeredAt.getTime() + atOnceMilliseconds),
  });
  return left > 0
    ? null
    : {
        hostFirstName: firstName(host.name),
        reason: 'monthly_limit',
        registeredOn: boliviaDate(registeredAt).toISOString().slice(0, 10),
      };
};
