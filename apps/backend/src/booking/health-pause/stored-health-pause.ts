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
  createdAt: true,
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
      createdAt: true,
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

/** Days a plan did not use of its Freezes, by what this pause did to them. */
export const unusedDays = (
  pause: StoredHealthPause,
  effect: 'shortened' | 'withdrawn',
  subscriptionId: string,
): number =>
  pause.freezeEffects
    .filter(
      (item) =>
        item.freeze.subscriptionId === subscriptionId &&
        (effect === 'shortened'
          ? stillShortened(pause, item)
          : item.effect === 'withdrawn' &&
            item.stateBefore === FreezeState.APPROVED),
    )
    .reduce(
      (total, item) =>
        total +
        (effect === 'shortened'
          ? civilDaysBetween(item.freeze.endsOn, item.endsOnBefore)
          : civilDaysBetween(item.freeze.startsOn, item.endsOnBefore) + 1),
      0,
    );

/**
 * What the paused plan gained, once its own Freezes are taken off: below zero
 * when they had more days than the pause.
 */
export const gainedDays = (pause: StoredHealthPause): number =>
  pausedDays(pause) -
  unusedDays(pause, 'shortened', pause.subscriptionId) -
  unusedDays(pause, 'withdrawn', pause.subscriptionId);

/** The approved Freezes this pause removed for good. */
export const withdrawnFreezes = (pause: StoredHealthPause): string[] =>
  pause.freezeEffects
    .filter(
      (item) =>
        item.effect === 'withdrawn' &&
        item.stateBefore === FreezeState.APPROVED,
    )
    .map((item) => item.freezeId);

/** The ones that lost days with this pause, removed or cut short. */
export const lostFreezes = (pause: StoredHealthPause): string[] => [
  ...withdrawnFreezes(pause),
  ...pause.freezeEffects
    .filter((item) => stillShortened(pause, item))
    .map((item) => item.freezeId),
];
