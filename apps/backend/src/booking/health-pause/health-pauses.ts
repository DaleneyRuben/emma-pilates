import type { PrismaClient } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { runsOperations } from '../staff-access';
import { HealthPauseError } from './health-pause-errors';
import type { HealthPauseDates } from './plan-health-pause';
import { createHealthPausePreviews } from './preview-health-pause';
import { createHealthPauseCommands } from './prisma-health-pause';
import { readClientHealthPauses } from './prisma-health-pause-reads';

const requireOperations = (principal: AuthenticatedPrincipal): void => {
  if (!runsOperations(principal)) {
    throw new HealthPauseError('health_pause_access_denied');
  }
};

/** Everything the Administrator and the Coordinator do with a health pause. */
export const createHealthPauses = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; recordNotification: NotificationRecorder },
) => {
  const previews = createHealthPausePreviews(prisma, dependencies.now);
  return {
    ...createHealthPauseCommands(prisma, dependencies),
    list: async (
      query: { clientId: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      const read = await readClientHealthPauses(prisma, {
        ...query,
        now: dependencies.now(),
      });
      // The Coordinator does not open payments (ADR-0102).
      const seesPayments =
        principal.identity.kind === 'staff' &&
        principal.identity.role === 'administrator';
      return seesPayments ? read : { ...read, observedPaymentId: null };
    },
    previewGrant: async (
      command: HealthPauseDates & { clientId: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      return previews.grant(command);
    },
    previewChange: async (
      command: HealthPauseDates & { id: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      return previews.change(command);
    },
    previewEnd: async (
      command: { id: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      return previews.end(command);
    },
  };
};

export type HealthPauses = ReturnType<typeof createHealthPauses>;
