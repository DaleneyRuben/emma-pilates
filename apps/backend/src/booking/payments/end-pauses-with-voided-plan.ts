import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { boliviaDate } from '../../time/bolivia-time';
import { promoteWaitlistInTransaction } from '../commands/waitlist-promotion';
import { endHealthPausesOfVoidedPlan } from '../health-pause/end-with-voided-plan';
import { HealthPauseError } from '../health-pause/health-pause-errors';
import { loadHealthPauseFacts } from '../health-pause/load-health-pause';
import {
  leavesPauseOutside,
  planHealthPauseRemoval,
} from '../health-pause/plan-health-pause';
import {
  endFreezeOfVoidedPlan,
  withdrawFreezeRequestOfVoidedPlan,
} from './end-freeze-with-voided-plan';
import { cancelForFreeze } from './freeze-cancellations';

type VoidedPlan = {
  clientId: string;
  subscriptionId: string;
  actor: AuditActor;
  now: Date;
};

/**
 * Ends the health pauses and the Freeze of a plan whose sale is voided. Both
 * move the plans after it, so those plans' own pauses are looked at once, on
 * the dates they get. Answers whether there was any.
 */
export const endPausesOfVoidedPlan = async (
  transaction: Prisma.TransactionClient,
  input: VoidedPlan,
): Promise<boolean> => {
  const { clientId, subscriptionId, now } = input;
  await withdrawFreezeRequestOfVoidedPlan(transaction, input);
  const endedPause = await endHealthPausesOfVoidedPlan(transaction, input);
  const endedFreeze = await endFreezeOfVoidedPlan(transaction, input);
  if (!endedPause && !endedFreeze) return false;

  const { facts, stored } = await loadHealthPauseFacts(transaction, {
    clientId,
    since: boliviaDate(now),
    now,
    current: null,
  });
  if (
    leavesPauseOutside(
      facts.otherPauses.filter(
        (pause) => pause.subscriptionId !== subscriptionId,
      ),
      stored,
      stored.get(subscriptionId)!.startsOn,
    )
  ) {
    throw new HealthPauseError('health_pause_other_outside_plan');
  }

  return true;
};

/**
 * A plan that came back may no longer reach a class booked in its last days.
 * Asked once every plan has its final dates. The void sees to the classes of
 * the voided one.
 */
export const cancelClassesLeftOutside = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  { clientId, subscriptionId, actor, now }: VoidedPlan,
): Promise<void> => {
  const { facts, sessionOf } = await loadHealthPauseFacts(transaction, {
    clientId,
    since: boliviaDate(now),
    now,
    current: null,
  });
  const uncovered = planHealthPauseRemoval(facts).filter(
    (item) => item.subscriptionId !== subscriptionId,
  );
  await cancelForFreeze(transaction, {
    clientId,
    bookings: uncovered,
    decidedAt: now,
    decidedByAccountId: actor.accountId,
  });
  for (const sessionId of new Set(
    uncovered.map((item) => sessionOf.get(item.bookingId)!),
  )) {
    await promoteWaitlistInTransaction(transaction, sessionId, {
      now: () => now,
      recordNotification,
    });
  }
};
