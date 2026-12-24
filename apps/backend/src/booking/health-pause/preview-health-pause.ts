import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { describeHealthPause } from './describe-health-pause';
import {
  requireStartWithinReach,
  type HealthPauseRole,
} from './earliest-start';
import { halvesToEnd } from './end-health-pause';
import { HealthPauseError } from './health-pause-errors';
import type { HealthPauseDates } from './plan-health-pause';
import { decideDates, decideEnd } from './preview-decisions';
import { rehearseEnding } from './rehearse-ending';
import type { Actor } from './settle-health-pause';
import { loadHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

/** What each decision would do, worked out by the code that does it. */
export const createHealthPausePreviews = (
  prisma: PrismaClient,
  now: () => Date,
) => {
  const reading = <Result>(
    work: (transaction: Transaction) => Promise<Result>,
  ) =>
    prisma.$transaction(work, {
      isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
    });
  const requirePause = async (transaction: Transaction, id: string) => {
    const current = await loadHealthPause(transaction, id);
    if (current === null) throw new HealthPauseError('health_pause_not_found');
    return current;
  };

  return {
    grant: (
      command: HealthPauseDates & { clientId: string },
      role: HealthPauseRole,
    ) =>
      reading(async (transaction) => {
        const { clientId, ...dates } = command;
        const instant = now();
        requireStartWithinReach({
          role,
          startsOn: dates.startsOn,
          currentStartsOn: null,
          now: instant,
        });
        const client = await transaction.client.findFirst({
          where: { id: clientId, deletedAt: null },
          select: { id: true },
        });
        if (client === null) {
          throw new HealthPauseError('health_pause_client_not_found');
        }
        return describeHealthPause(
          transaction,
          await decideDates(transaction, {
            action: 'grant',
            clientId,
            dates,
            current: null,
            now: instant,
          }),
        );
      }),
    change: (
      command: HealthPauseDates & { id: string },
      role: HealthPauseRole,
    ) =>
      reading(async (transaction) => {
        const { id, ...dates } = command;
        const current = await requirePause(transaction, id);
        const instant = now();
        requireStartWithinReach({
          role,
          startsOn: dates.startsOn,
          currentStartsOn: current.startsOn,
          now: instant,
        });
        return describeHealthPause(
          transaction,
          await decideDates(transaction, {
            action: 'change',
            clientId: current.clientId,
            dates,
            current,
            now: instant,
          }),
        );
      }),
    end: async (command: { id: string }, actor: Actor) => {
      const instant = now();
      const alone = await reading(async (transaction) => {
        const pause = await requirePause(transaction, command.id);
        const halves = await halvesToEnd(transaction, pause, instant);
        if (halves.length === 0) {
          throw new HealthPauseError('health_pause_already_ended');
        }
        if (halves.length > 1) return null;
        const current = await requirePause(transaction, halves[0]);
        return describeHealthPause(
          transaction,
          await decideEnd(transaction, current, instant),
        );
      });
      return alone ?? rehearseEnding(prisma, command, actor, instant);
    },
  };
};
