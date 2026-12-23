import { randomUUID } from 'node:crypto';
import { createPrismaEvaluationCommands } from '../../src/booking/evaluations/prisma-evaluation-commands';
import { StudioClosureError } from '../../src/booking/studio-closures/studio-closure-errors';
import {
  createStudioClosures,
  type CloseStudioCommand,
} from '../../src/booking/studio-closures/studio-closures';
import {
  createNotificationsRecorder,
  recordNotification,
  type NotificationsRecorder,
} from '../../src/notifications/prisma-notification-store';
import {
  dates,
  startHealthPauseWorld,
  today,
} from './health-pause-test-support';

export const closureCodeOf = async (
  work: Promise<unknown>,
): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    return error instanceof StudioClosureError ? error.code : String(error);
  }
};

/**
 * The health pause world, on noon of 21 September 2026 in La Paz, with a
 * studio that can close some days.
 */
export const startCloseDaysWorld = async () => {
  const world = await startHealthPauseWorld();
  const { prisma, administrator } = world;
  const { branchId } = await prisma.session.findFirstOrThrow({
    select: { branchId: true },
  });

  const closures = (
    now: Date = today,
    recorder: NotificationsRecorder = createNotificationsRecorder(null),
  ) =>
    createStudioClosures(prisma, {
      now: () => now,
      recordNotifications: recorder,
      cancelEvaluation: createPrismaEvaluationCommands(prisma, {
        now: () => now,
        recordNotification,
      }).cancelAsStaffWithin,
    });

  const closing = (
    startsOn: string,
    endsOn: string,
    options: Partial<CloseStudioCommand> = {},
  ): CloseStudioCommand => ({
    branchId,
    ...dates(startsOn, endsOn),
    reason: 'blockades',
    customReason: null,
    addsDays: true,
    requestKey: randomUUID(),
    ...options,
  });

  const close = (
    startsOn: string,
    endsOn: string,
    options: Partial<CloseStudioCommand> & { now?: Date } = {},
  ) => {
    const { now, ...command } = options;
    return closures(now).close(
      closing(startsOn, endsOn, command),
      administrator,
    );
  };

  /** Forgets every closure: each test stands on a studio that never closed. */
  const forgetClosures = async () => {
    await prisma.studioClosureMove.deleteMany();
    await prisma.studioClosure.deleteMany();
  };

  /** Her plans as «start → end», in order. */
  const termsOf = async (clientId: string) =>
    (
      await prisma.subscription.findMany({
        where: { clientId },
        orderBy: { startsOn: 'asc' },
        select: { startsOn: true, endsOn: true },
      })
    ).map(({ startsOn, endsOn }) =>
      [startsOn, endsOn]
        .map((date) => date.toISOString().slice(0, 10))
        .join(' → '),
    );

  const textsOf = async (accountId: string) =>
    (
      await prisma.notification.findMany({
        where: { accountId },
        orderBy: [{ createdAt: 'asc' }, { type: 'desc' }],
        select: { type: true, title: true, message: true },
      })
    ).map(({ type, title, message }) => `${type}: ${title}. ${message}`);

  return {
    ...world,
    branchId,
    closures,
    closing,
    close,
    forgetClosures,
    termsOf,
    textsOf,
  };
};

export type CloseDaysWorld = Awaited<ReturnType<typeof startCloseDaysWorld>>;
