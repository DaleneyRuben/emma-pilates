import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { decideHealthPause } from './decide-health-pause';
import { withItsHalves } from './pause-halves';
import type { HealthPauseDates } from './plan-health-pause';
import { applyHealthPause, type Actor } from './settle-health-pause';
import type { StoredHealthPause } from './stored-health-pause';

export const sameDates = (
  one: HealthPauseDates,
  other: HealthPauseDates,
): boolean =>
  one.startsOn.getTime() === other.startsOn.getTime() &&
  one.endsOn.getTime() === other.endsOn.getTime();

/** New dates for a pause she has, with everything that follows from them. */
export const applyChange = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  current: StoredHealthPause,
  next: HealthPauseDates & { note: string | null },
  {
    event,
    tell,
    actor,
    now,
  }: { event: 'changed' | 'ended'; tell: boolean; actor: Actor; now: Date },
): Promise<void> => {
  const { note, ...dates } = next;
  const { loaded, outcome } = await decideHealthPause(transaction, {
    clientId: current.clientId,
    dates,
    current,
    now,
  });
  const pause = await transaction.healthPause.update({
    where: { id: current.id },
    data: {
      ...dates,
      note,
      subscriptionId: outcome.subscriptionId,
      version: { increment: 1 },
    },
  });
  // A screen that showed the pause before this names any of its halves.
  await transaction.healthPause.updateMany({
    where: {
      id: { in: await withItsHalves(transaction, pause), not: pause.id },
      deletedAt: null,
    },
    data: { version: { increment: 1 } },
  });
  await applyHealthPause(transaction, recordNotification, {
    event,
    pause,
    current,
    loaded,
    outcome,
    tell: tell && !sameDates(current, dates),
    actor,
    now,
  });
};
