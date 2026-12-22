import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { addCivilDays } from '../../time/bolivia-time';
import {
  applyFreezeEffects,
  restorableFreezes,
  restoreFreezes,
} from './apply-health-pause-freezes';
import { writePlanDates, writeSaleMoves } from './apply-health-pause-plans';
import { loadHealthPauseFacts } from './load-health-pause';
import { HealthPauseError } from './health-pause-errors';
import {
  leavesPauseOutside,
  planHealthPauseRemoval,
  type HealthPauseDates,
} from './plan-health-pause';
import { settleHealthPause, type Actor } from './settle-health-pause';
import { pausedDays, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

export const decideHealthPauseRemoval = async (
  transaction: Transaction,
  current: StoredHealthPause,
  now: Date,
) => {
  const loaded = await loadHealthPauseFacts(transaction, {
    clientId: current.clientId,
    since: current.startsOn,
    now,
    current,
  });
  const freezes = await restorableFreezes(transaction, current, now);
  // A Freeze that comes back brings its days with it, to its own plan.
  const restoredDays = (planId: string): number =>
    freezes
      .filter((effect) => effect.freeze.subscriptionId === planId)
      .reduce(
        (total, effect) =>
          total +
          pausedDays({
            startsOn: effect.freeze.startsOn,
            endsOn: effect.endsOnBefore,
          }),
        0,
      );
  const plans = loaded.facts.plans.map((plan) => ({
    ...plan,
    endsOn: addCivilDays(plan.endsOn, restoredDays(plan.id)),
  }));
  const planDates = new Map<string, HealthPauseDates>(
    plans.map((plan) => [plan.id, plan]),
  );
  if (
    leavesPauseOutside(
      loaded.facts.otherPauses,
      planDates,
      loaded.stored.get(current.subscriptionId)!.startsOn,
    )
  ) {
    throw new HealthPauseError('health_pause_other_outside_plan');
  }
  return {
    loaded,
    freezes,
    planDates,
    returns: planHealthPauseRemoval({ ...loaded.facts, plans }),
  };
};

export const removeHealthPause = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  current: StoredHealthPause,
  actor: Actor,
  now: Date,
): Promise<void> => {
  const { loaded, planDates, freezes, returns } =
    await decideHealthPauseRemoval(transaction, current, now);
  const pause = await transaction.healthPause.update({
    where: { id: current.id },
    data: { deletedAt: now, version: { increment: 1 } },
  });
  await writePlanDates(transaction, loaded, planDates, now);
  await writeSaleMoves(transaction, loaded, [], {
    pauseId: current.id,
    current,
  });
  const effectInput = {
    pauseId: current.id,
    accountId: actor.accountId,
    audit: actor.audit,
    now,
  };
  await applyFreezeEffects(transaction, [], current, effectInput);
  await restoreFreezes(transaction, freezes, effectInput);
  await settleHealthPause(transaction, recordNotification, {
    event: 'removed',
    pause,
    current,
    loaded,
    planDates,
    returns,
    tell: true,
    actor,
    now,
  });
};
