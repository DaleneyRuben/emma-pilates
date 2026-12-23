import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { noClosedDays, openDaysIn } from '../studio-closures/closed-days';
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
} from './plan-health-pause';
import { settleHealthPause, type Actor } from './settle-health-pause';
import { withoutHealthPause } from './without-health-pause';
import type { StoredHealthPause } from './stored-health-pause';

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
  const closed = loaded.facts.closedDays ?? noClosedDays;
  const freezes = await restorableFreezes(transaction, current, now);
  const { planDates, sales } = withoutHealthPause(
    loaded.facts,
    current.subscriptionId,
    freezes.map((effect) => ({
      freezeId: effect.freezeId,
      subscriptionId: effect.freeze.subscriptionId,
      days: openDaysIn(
        {
          startsOn: effect.freeze.startsOn,
          endsOn: effect.endsOnBefore,
        },
        closed,
      ),
    })),
  );
  if (
    leavesPauseOutside(
      loaded.facts.otherPauses,
      planDates,
      loaded.stored.get(current.subscriptionId)!.startsOn,
      closed,
    )
  ) {
    throw new HealthPauseError('health_pause_other_outside_plan');
  }
  return {
    loaded,
    freezes,
    planDates,
    sales,
    returns: planHealthPauseRemoval({
      ...loaded.facts,
      plans: loaded.facts.plans.map((plan) => ({
        ...plan,
        ...planDates.get(plan.id),
      })),
    }),
  };
};

export const removeHealthPause = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  current: StoredHealthPause,
  actor: Actor,
  now: Date,
): Promise<void> => {
  const { loaded, planDates, sales, freezes, returns } =
    await decideHealthPauseRemoval(transaction, current, now);
  const pause = await transaction.healthPause.update({
    where: { id: current.id },
    data: { deletedAt: now, version: { increment: 1 } },
  });
  await writePlanDates(transaction, loaded, planDates, now);
  await writeSaleMoves(transaction, loaded, sales, {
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
