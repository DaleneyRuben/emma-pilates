import type { Prisma } from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { applyChange } from './change-health-pause';
import { HealthPauseError } from './health-pause-errors';
import { liveHalves } from './pause-halves';
import type { HealthPauseDates } from './plan-health-pause';
import { removeHealthPause } from './remove-health-pause';
import type { Actor } from './settle-health-pause';
import { loadHealthPause, type StoredHealthPause } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

/**
 * What «Terminar» still has to close, last half first, so each one is ended
 * with nothing of the pause after it. Empty when it already ended yesterday.
 */
export const halvesToEnd = async (
  transaction: Transaction,
  pause: { id: string; clientId: string; startsOn: Date },
  now: Date,
): Promise<string[]> => {
  const today = boliviaDate(now);
  const halves = await liveHalves(transaction, pause);
  const open = halves.filter(({ endsOn }) => endsOn >= today);
  const last = halves.at(-1);
  if (
    open.length === 0 &&
    (last === undefined || last.endsOn < addCivilDays(today, -1))
  ) {
    throw new HealthPauseError('health_pause_already_ended');
  }
  return open.map(({ id }) => id).reverse();
};

/** The dates a half keeps, or null when it goes away whole. */
export const datesOnceEnded = (
  { startsOn }: HealthPauseDates,
  now: Date,
): HealthPauseDates | null => {
  const today = boliviaDate(now);
  return startsOn < today
    ? { startsOn, endsOn: addCivilDays(today, -1) }
    : null;
};

export const endHalves = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  halves: readonly string[],
  actor: Actor,
  now: Date,
  /** Reads each one before it is ended. */
  before?: (current: StoredHealthPause) => Promise<void>,
): Promise<void> => {
  let back: HealthPauseDates | null = null;
  for (const id of halves) {
    const current = await loadHealthPause(transaction, id);
    if (current === null) throw new HealthPauseError('health_pause_not_found');
    await before?.(current);
    const tell = id === halves.at(-1);
    const dates = datesOnceEnded(current, now);
    if (dates === null) {
      back = await removeHealthPause(
        transaction,
        recordNotification,
        current,
        actor,
        now,
        { tell, back },
      );
    } else {
      await applyChange(
        transaction,
        recordNotification,
        current,
        { ...dates, note: current.note },
        { event: 'ended', tell, actor, now },
      );
    }
  }
};
