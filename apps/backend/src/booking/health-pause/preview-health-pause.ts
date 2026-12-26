import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import {
  describeHealthPause,
  type HealthPausePreview,
} from './describe-health-pause';
import {
  requireStartWithinReach,
  type HealthPauseRole,
} from './earliest-start';
import { halvesToEnd } from './end-health-pause';
import { HealthPauseError } from './health-pause-errors';
import { liveHalves } from './pause-halves';
import type { HealthPauseDates } from './plan-health-pause';
import { decideDates, decideEnd } from './preview-decisions';
import { rehearseEnding } from './rehearse-ending';
import type { Actor } from './settle-health-pause';
import { loadHealthPause, pausedDays } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

// A half that begins today has no day to keep, but the pause began with the
// half before it: ending it ends a pause, and does not take one off.
const fromItsFirstDay = (
  preview: HealthPausePreview,
  startsOn: Date,
  now: Date,
): HealthPausePreview => {
  if (startsOn >= preview.startsOn) return preview;
  const today = boliviaDate(now);
  const dates = { startsOn, endsOn: addCivilDays(today, -1) };
  return {
    ...preview,
    action: 'end',
    ...dates,
    days: pausedDays(dates),
    canBookFrom: today,
  };
};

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
      const { startsOn, alone } = await reading(async (transaction) => {
        const pause = await requirePause(transaction, command.id);
        const [first] = await liveHalves(transaction, pause);
        const halves = await halvesToEnd(transaction, pause, instant);
        if (halves.length === 0) {
          throw new HealthPauseError('health_pause_already_ended');
        }
        if (halves.length > 1) return { startsOn: first.startsOn };
        const current = await requirePause(transaction, halves[0]);
        return {
          startsOn: first.startsOn,
          alone: await describeHealthPause(
            transaction,
            await decideEnd(transaction, current, instant),
          ),
        };
      });
      return fromItsFirstDay(
        alone ?? (await rehearseEnding(prisma, command, actor, instant)),
        startsOn,
        instant,
      );
    },
  };
};
