import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { addCivilDays } from '../../time/bolivia-time';
import {
  describeHealthPause,
  type HealthPausePreview,
} from './describe-health-pause';
import { endHalves, halvesToEnd } from './end-health-pause';
import { HealthPauseError } from './health-pause-errors';
import { decideEnd } from './preview-decisions';
import type { Actor } from './settle-health-pause';
import { loadHealthPause, pausedDays } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;
type NextPlan = HealthPausePreview['nextPlans'][number];

/** Takes everything the rehearsal wrote back. */
class Rehearsed extends Error {}

// Each step starts where the one before left the same plan.
const joinMoves = (moves: readonly NextPlan[]): NextPlan[] => {
  const joined: NextPlan[] = [];
  for (const move of moves) {
    const before = joined.findIndex(
      (one) =>
        one.planName === move.planName &&
        one.pending === move.pending &&
        one.startsOnAfter.getTime() === move.startsOn.getTime(),
    );
    if (before === -1) joined.push(move);
    else {
      const { startsOnAfter } = move;
      joined[before] = { ...joined[before], startsOnAfter };
    }
  }
  return joined.filter(
    (one) => one.startsOn.getTime() !== one.startsOnAfter.getTime(),
  );
};

const joinSteps = async (
  transaction: Transaction,
  /** Last half first, as they are ended. */
  steps: readonly HealthPausePreview[],
  planEnds: ReadonlyMap<string, Date>,
): Promise<HealthPausePreview> => {
  const first = steps.at(-1)!;
  const dates = {
    startsOn: first.startsOn,
    endsOn: first.action === 'remove' ? steps[0].endsOn : first.endsOn,
  };
  const after = await transaction.subscription.findMany({
    where: { id: { in: [...planEnds.keys()] } },
    select: { id: true, planNameSnapshot: true, startsOn: true, endsOn: true },
    orderBy: { startsOn: 'asc' },
  });
  const plans = after.map((plan) => ({
    subscriptionId: plan.id,
    planName: plan.planNameSnapshot,
    endsOn: planEnds.get(plan.id)!,
    endsOnAfter: plan.endsOn,
  }));
  const own = first.plan.subscriptionId;
  return {
    ...first,
    ...dates,
    days: pausedDays(dates),
    canBookFrom: addCivilDays(dates.endsOn, 1),
    plan: plans.find((plan) => plan.subscriptionId === own)!,
    otherPlans: plans.filter((plan) => plan.subscriptionId !== own),
    nextPlans: joinMoves(steps.flatMap((step) => step.nextPlans)),
    freezes: steps.flatMap((step) => step.freezes),
    returnedClasses: steps.flatMap((step) => step.returnedClasses),
    cancelledBookings: steps.flatMap((step) => step.cancelledBookings),
    countedAgain: steps.flatMap((step) => step.countedAgain),
    cancelledBookingsNotRestored: steps.reduce(
      (total, step) => total + step.cancelledBookingsNotRestored,
      0,
    ),
    recoversFounderPlace: steps.some((step) => step.recoversFounderPlace),
  };
};

/**
 * What «Terminar» would do to a pause two plans share: the second step is
 * decided on what the first one left, so both are done for real, read, and
 * rolled back. Nobody is told.
 */
export const rehearseEnding = (
  prisma: PrismaClient,
  { id }: { id: string },
  actor: Actor,
  now: Date,
): Promise<HealthPausePreview> =>
  retrySerializable(async () => {
    let preview: HealthPausePreview | undefined;
    try {
      await prisma.$transaction(
        async (transaction) => {
          const pause = await loadHealthPause(transaction, id);
          if (pause === null) {
            throw new HealthPauseError('health_pause_not_found');
          }
          const halves = await halvesToEnd(transaction, pause, now);
          // Ended on another screen since it was asked for.
          if (halves.length === 0) {
            throw new HealthPauseError('health_pause_already_ended');
          }
          const steps: HealthPausePreview[] = [];
          const planEnds = new Map(
            (
              await transaction.healthPause.findMany({
                where: { id: { in: halves } },
                select: {
                  subscription: { select: { id: true, endsOn: true } },
                },
              })
            ).map(({ subscription }) => [subscription.id, subscription.endsOn]),
          );
          await endHalves(
            transaction,
            () => Promise.resolve(),
            halves,
            actor,
            now,
            async (current) => {
              steps.push(
                await describeHealthPause(
                  transaction,
                  await decideEnd(transaction, current, now),
                ),
              );
            },
          );
          preview = await joinSteps(transaction, steps, planEnds);
          throw new Rehearsed();
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead,
          timeout: 15_000,
        },
      );
    } catch (error) {
      if (!(error instanceof Rehearsed)) throw error;
    }
    return preview!;
  });
