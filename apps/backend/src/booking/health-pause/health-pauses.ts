import type { PrismaClient } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { runsOperations } from '../staff-access';
import { earliestStartFor, healthPauseRoleOf } from './earliest-start';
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
      const now = dependencies.now();
      const role = healthPauseRoleOf(principal);
      const found = await readClientHealthPauses(prisma, { ...query, now });
      const earliestStartsOn = earliestStartFor(role, now);
      const read = {
        ...found,
        earliestStartsOn,
        pauses: found.pauses.map((pause) => ({
          ...pause,
          canChangeFirstDay:
            (pause.state === 'scheduled' || pause.state === 'active') &&
            (earliestStartsOn === null || pause.startsOn >= earliestStartsOn),
        })),
      };
      // The Coordinator does not open payments (ADR-0102).
      return role === 'administrator'
        ? read
        : { ...read, observedPaymentId: null };
    },
    previewGrant: async (
      command: HealthPauseDates & { clientId: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      return previews.grant(command, healthPauseRoleOf(principal));
    },
    previewChange: async (
      command: HealthPauseDates & { id: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      return previews.change(command, healthPauseRoleOf(principal));
    },
    previewEnd: async (
      command: { id: string },
      principal: AuthenticatedPrincipal,
    ) => {
      requireOperations(principal);
      return previews.end(command, {
        accountId: principal.accountId,
        audit: auditActorOf(principal),
      });
    },
  };
};

export type HealthPauses = ReturnType<typeof createHealthPauses>;
