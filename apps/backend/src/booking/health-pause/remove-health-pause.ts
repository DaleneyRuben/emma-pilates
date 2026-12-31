import { FreezeState, type Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { noClosedDays, openDaysIn } from '../studio-closures/closed-days';
import {
  applyFreezeEffects,
  restorableFreezes,
  restoreFreezes,
} from './apply-health-pause-freezes';
import { writePlanDates, writeSaleMoves } from './apply-health-pause-plans';
import { passPausesOn } from '../payments/paid-days-of-client';
import { decidePaidDays, pausesAfter } from './decided-paid-days';
import { loadHealthPauseFacts } from './load-health-pause';
import { HealthPauseError } from './health-pause-errors';
import {
  leavesPauseOutside,
  planHealthPauseRemoval,
  type HealthPauseDates,
} from './plan-health-pause';
import { settleHealthPause, type Actor } from './settle-health-pause';
import { withoutHealthPause } from './without-health-pause';
import { stillShortened, type StoredHealthPause } from './stored-health-pause';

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
  const withFreezes = (effects: StoredHealthPause['freezeEffects']) =>
    withoutHealthPause(
      loaded.facts,
      current.subscriptionId,
      effects.map((effect) => ({
        freezeId: effect.freezeId,
        subscriptionId: effect.freeze.subscriptionId,
        // One beyond the end a renewal left its plan with had given it none.
        days:
          effect.freeze.startsOn >
          (loaded.stored.get(effect.freeze.subscriptionId)?.endsOn ??
            effect.freeze.startsOn)
            ? 0
            : openDaysIn(
                {
                  startsOn: effect.freeze.startsOn,
                  endsOn: effect.endsOnBefore,
                },
                closed,
              ),
      })),
    );
  const candidates = await restorableFreezes(transaction, current, now);
  // A new Opening Date may have moved a plan past its Freeze. The start that
  // counts is the one the plan has with this pause off, which had moved it too.
  const { planDates: starts } = withFreezes(candidates);
  const freezes = candidates.filter(({ freeze }) => {
    const plan = starts.get(freeze.subscriptionId);
    // The plan of a voided sale is not among them, and its Freeze went with it.
    return plan !== undefined && plan.startsOn <= freeze.startsOn;
  });
  const { planDates: without, sales } = withFreezes(freezes);
  if (
    leavesPauseOutside(
      loaded.facts.otherPauses,
      without,
      loaded.stored.get(current.subscriptionId)!.startsOn,
      closed,
    )
  ) {
    throw new HealthPauseError('health_pause_other_outside_plan');
  }
  const kept = await decidePaidDays(transaction, {
    clientId: current.clientId,
    loaded,
    planDates: without,
    pauses: pausesAfter(loaded, {
      restored: freezes
        .filter((effect) => effect.stateBefore === FreezeState.APPROVED)
        .map((effect) => ({
          startsOn: effect.freeze.startsOn,
          endsOn: effect.endsOnBefore,
        })),
    }),
  });
  const planDates = new Map<string, HealthPauseDates>([
    ...without,
    ...kept.map((plan) => [plan.id, plan] as const),
  ]);
  return {
    kept,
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

// The first normal pause that is whole again, for her notice.
const firstBack = (
  current: StoredHealthPause,
  restored: StoredHealthPause['freezeEffects'],
): HealthPauseDates | null => {
  const [first] = [
    ...restored,
    ...current.freezeEffects.filter((effect) =>
      stillShortened(current, effect),
    ),
  ].sort(
    (left, right) =>
      left.freeze.startsOn.getTime() - right.freeze.startsOn.getTime(),
  );
  return first === undefined
    ? null
    : { startsOn: first.freeze.startsOn, endsOn: first.endsOnBefore };
};

export const removeHealthPause = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  current: StoredHealthPause,
  actor: Actor,
  now: Date,
  /** Of a pause in two halves: only the last step speaks, for all of it. */
  half: { tell: boolean; back: HealthPauseDates | null } = {
    tell: true,
    back: null,
  },
): Promise<HealthPauseDates | null> => {
  const { loaded, planDates, sales, freezes, returns, kept } =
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
  await passPausesOn(
    transaction,
    { clientId: current.clientId, actor: actor.audit, now },
    kept,
  );
  const back = firstBack(current, freezes) ?? half.back;
  await settleHealthPause(transaction, recordNotification, {
    event: 'removed',
    pause,
    current,
    loaded,
    planDates,
    returns,
    tell: half.tell,
    back,
    actor,
    now,
  });
  return back;
};
