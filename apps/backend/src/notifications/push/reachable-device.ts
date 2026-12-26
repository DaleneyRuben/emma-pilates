import type { Prisma } from '../../generated/prisma/client';

// A device is reachable while it is active and an Authentication Session that
// uses it is still live, so an expired sign-in stops receiving pushes.
export const reachableDevice = (at: Date): Prisma.AccountDeviceWhereInput => ({
  deactivatedAt: null,
  sessions: {
    some: {
      revokedAt: null,
      deletedAt: null,
      idleExpiresAt: { gt: at },
      absoluteExpiresAt: { gt: at },
    },
  },
});
