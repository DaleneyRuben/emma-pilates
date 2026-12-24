import type { Prisma } from '../../generated/prisma/client';
import { monthlyInvites, type MonthlyInvites } from './guest-pass';
import { readInviteLimits } from './invite-limits';
import { readWaitingInvitations } from './waiting-invitations';

type Reader = Pick<
  Prisma.TransactionClient,
  'subscription' | 'guestPass' | 'clientAcquisition' | 'studioSettingsVersion'
>;

/**
 * The one count of the free classes a host gives in a month: the Guest Passes
 * of the friends who registered in it and the ones that still wait (booking
 * ADR-0021). What opens a pass, what she is told and what the invite page
 * promises all read it.
 */
export const readMonthlyInvites = async (
  reader: Reader,
  input: {
    hostClientId: string;
    at: Date;
    /** The friend it is asked for, who does not take her own place. */
    friendClientId?: string;
    /** Leaves out the friends who registered after that moment. */
    until?: Date;
  },
): Promise<MonthlyInvites> => {
  const waiting = await readWaitingInvitations(
    reader,
    input.hostClientId,
    input.at,
  );
  const passes = await reader.guestPass.findMany({
    where: {
      hostClientId: input.hostClientId,
      friendClientId: { not: input.friendClientId },
      deletedAt: null,
    },
    select: { createdAt: true },
  });
  return monthlyInvites({
    at: input.at,
    invitations: [
      ...passes.map(({ createdAt }) => createdAt),
      ...waiting
        .filter(({ friendClientId }) => friendClientId !== input.friendClientId)
        .map(({ registeredAt }) => registeredAt),
    ].filter((at) => input.until === undefined || at <= input.until),
    limit: (await readInviteLimits(reader)).at(input.at),
  });
};
