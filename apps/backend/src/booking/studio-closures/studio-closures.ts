import type { PrismaClient } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import type {
  ClosureReason,
  StudioClosureDto,
  StudioClosurePreviewDto,
} from './studio-closure.dto';

export type ClosureDates = { startsOn: Date; endsOn: Date };

export type CloseStudioCommand = ClosureDates & {
  branchId: string;
  reason: ClosureReason;
  customReason: string | null;
  addsDays: boolean;
  requestKey: string;
};

/** «Cerrar días»: what closing would do, and closing. */
export type StudioClosures = {
  preview(
    query: ClosureDates & { branchId: string },
    principal: AuthenticatedPrincipal,
  ): Promise<StudioClosurePreviewDto>;
  close(
    command: CloseStudioCommand,
    principal: AuthenticatedPrincipal,
  ): Promise<StudioClosureDto>;
};

// Only the contract so far: the web session builds on it.
const notBuilt = (...given: unknown[]): Error =>
  new Error(`Not built yet (${given.length})`);

export const createStudioClosures = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; recordNotification: NotificationRecorder },
): StudioClosures => ({
  preview: () => Promise.reject(notBuilt(prisma, dependencies)),
  close: () => Promise.reject(notBuilt(prisma, dependencies)),
});
