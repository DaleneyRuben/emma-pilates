import type { Prisma } from '../../generated/prisma/client';

/** How many friends a host may invite in a month, as the rule changes. */
export type InviteLimits = {
  /** The number in force at that moment. */
  at(moment: Date): number;
  /** The highest one from that moment on. */
  highestSince(moment: Date): number;
};

/**
 * Owner, 2026-12-24 (R22): the Administrator changes the number for a
 * promotion. An invitation keeps the one it was made under, so a lower number
 * takes back nothing given and a higher one opens no class for a friend who
 * registered without it. Every version of the Studio Settings stays, in the
 * order they were saved, so nothing else has to be stored.
 */
export const inviteLimitsFrom = (
  versions: readonly { createdAt: Date; invitesPerHostPerMonth: number }[],
): InviteLimits => {
  const from = (moment: Date): number =>
    Math.max(
      0,
      versions.findLastIndex(({ createdAt }) => createdAt <= moment),
    );
  return {
    at: (moment) => versions[from(moment)]?.invitesPerHostPerMonth ?? 0,
    highestSince: (moment) =>
      Math.max(
        0,
        ...versions
          .slice(from(moment))
          .map(({ invitesPerHostPerMonth }) => invitesPerHostPerMonth),
      ),
  };
};

export const readInviteLimits = async (
  reader: Pick<Prisma.TransactionClient, 'studioSettingsVersion'>,
): Promise<InviteLimits> =>
  inviteLimitsFrom(
    await reader.studioSettingsVersion.findMany({
      orderBy: { version: 'asc' },
      select: { createdAt: true, invitesPerHostPerMonth: true },
    }),
  );
