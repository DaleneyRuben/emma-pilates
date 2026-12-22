import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';

type Transaction = Prisma.TransactionClient;

const dayMilliseconds = 24 * 60 * 60 * 1_000;

export const civilDaysBetween = (from: Date, until: Date): number =>
  Math.round((until.getTime() - from.getTime()) / dayMilliseconds);

const pauseSelect = {
  id: true,
  clientId: true,
  subscriptionId: true,
  startsOn: true,
  endsOn: true,
  note: true,
  version: true,
  returnedClasses: {
    where: { countedAgainAt: null },
    select: {
      id: true,
      cause: true,
      bookingId: true,
      booking: { select: { subscriptionId: true } },
    },
  },
  freezeEffects: {
    where: { restoredAt: null },
    select: {
      id: true,
      freezeId: true,
      effect: true,
      stateBefore: true,
      endsOnBefore: true,
      decidedByAccountIdBefore: true,
      decidedAtBefore: true,
      freeze: {
        select: { subscriptionId: true, startsOn: true, endsOn: true },
      },
    },
  },
  saleMoves: {
    select: { id: true, paymentId: true, purchaseIntentId: true, days: true },
  },
} satisfies Prisma.HealthPauseSelect;

/** A live pause with everything it did, which is what a change takes off. */
export type StoredHealthPause = Prisma.HealthPauseGetPayload<{
  select: typeof pauseSelect;
}>;

export const loadHealthPause = (
  transaction: Transaction,
  id: string,
): Promise<StoredHealthPause | null> =>
  transaction.healthPause.findFirst({
    where: { id, deletedAt: null },
    select: pauseSelect,
  });

export const pausedDays = (dates: { startsOn: Date; endsOn: Date }): number =>
  civilDaysBetween(dates.startsOn, dates.endsOn) + 1;

// A Freeze another pause cut again is no longer as this one left it.
export const stillShortened = (
  pause: StoredHealthPause,
  effect: StoredHealthPause['freezeEffects'][number],
): boolean =>
  effect.effect === 'shortened' &&
  effect.freeze.endsOn.getTime() === addCivilDays(pause.startsOn, -1).getTime();

/** Plan days a Freeze of this pause did not use, by what happened to it. */
export const unusedDays = (
  pause: StoredHealthPause,
  effect: 'shortened' | 'withdrawn',
): number =>
  pause.freezeEffects
    .filter((item) =>
      effect === 'shortened'
        ? stillShortened(pause, item)
        : item.effect === 'withdrawn' &&
          item.stateBefore === FreezeState.APPROVED,
    )
    .reduce(
      (total, item) =>
        total +
        (effect === 'shortened'
          ? civilDaysBetween(item.freeze.endsOn, item.endsOnBefore)
          : civilDaysBetween(item.freeze.startsOn, item.endsOnBefore) + 1),
      0,
    );

/** What the plan gained with this pause, and every later plan moved by. */
export const gainedDays = (pause: StoredHealthPause): number =>
  Math.max(
    0,
    pausedDays(pause) -
      unusedDays(pause, 'shortened') -
      unusedDays(pause, 'withdrawn'),
  );
