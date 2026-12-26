import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { openDaysIn, type ClosedDays } from '../studio-closures/closed-days';
import { beyondAbsorbed, readCutsOfPause } from './absorbed-days';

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
}> & {
  /** Its days that went with a plan a renewal cut: nothing gives them back. */
  absorbedDays: number;
};

export const loadHealthPause = async (
  transaction: Transaction,
  id: string,
): Promise<StoredHealthPause | null> => {
  const pause = await transaction.healthPause.findFirst({
    where: { id, deletedAt: null },
    select: pauseSelect,
  });
  if (pause === null) return null;
  const { absorbedDays, cutPlans } = await readCutsOfPause(transaction, pause);
  return {
    ...pause,
    absorbedDays,
    freezeEffects: pause.freezeEffects.filter(
      ({ freeze }) => !cutPlans.has(freeze.subscriptionId),
    ),
  };
};

export const pausedDays = (dates: { startsOn: Date; endsOn: Date }): number =>
  civilDaysBetween(dates.startsOn, dates.endsOn) + 1;

// A Freeze another pause cut again is no longer as this one left it.
export const stillShortened = (
  pause: StoredHealthPause,
  effect: StoredHealthPause['freezeEffects'][number],
): boolean =>
  effect.effect === 'shortened' &&
  effect.freeze.endsOn.getTime() === addCivilDays(pause.startsOn, -1).getTime();

/**
 * Days a plan did not use of its Freezes, by what this pause did to them. One
 * the studio closed was never theirs.
 */
export const unusedDays = (
  pause: StoredHealthPause,
  effect: 'shortened' | 'withdrawn',
  subscriptionId: string,
  closed: ClosedDays,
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
          ? openDaysIn(
              {
                startsOn: addCivilDays(item.freeze.endsOn, 1),
                endsOn: item.endsOnBefore,
              },
              closed,
            )
          : openDaysIn(
              { startsOn: item.freeze.startsOn, endsOn: item.endsOnBefore },
              closed,
            )),
      0,
    );

/** The days it has in its plan's end today. */
export const addedDays = (
  pause: StoredHealthPause,
  closed: ClosedDays,
): number => beyondAbsorbed(openDaysIn(pause, closed), pause.absorbedDays);

/**
 * What the paused plan gained, once its own Freezes are taken off: below zero
 * when they had more days than the pause.
 */
export const gainedDays = (
  pause: StoredHealthPause,
  closed: ClosedDays,
): number =>
  addedDays(pause, closed) -
  unusedDays(pause, 'shortened', pause.subscriptionId, closed) -
  unusedDays(pause, 'withdrawn', pause.subscriptionId, closed);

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
