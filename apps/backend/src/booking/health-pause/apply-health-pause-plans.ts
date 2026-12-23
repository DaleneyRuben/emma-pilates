import type { Prisma } from '../../generated/prisma/client';
import { SubscriptionState } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import type { LoadedHealthPause } from './load-health-pause';
import type { HealthPauseDates, HealthPauseSale } from './plan-health-pause';
import {
  civilDaysBetween,
  type StoredHealthPause,
} from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

/** Each plan's dates once the pause under decision is in (or out). */
export type PlanDates = ReadonlyMap<string, HealthPauseDates>;

// A plan with days left is current again, whenever it expired.
export const writePlanDates = async (
  transaction: Transaction,
  loaded: LoadedHealthPause,
  dates: PlanDates,
  now: Date,
): Promise<void> => {
  for (const plan of loaded.facts.plans) {
    const stored = loaded.stored.get(plan.id)!;
    const next = dates.get(plan.id) ?? plan;
    if (
      next.startsOn.getTime() === stored.startsOn.getTime() &&
      next.endsOn.getTime() === stored.endsOn.getTime()
    ) {
      continue;
    }
    await transaction.subscription.update({
      where: { id: plan.id },
      data: {
        startsOn: next.startsOn,
        endsOn: next.endsOn,
        ...(next.endsOn >= boliviaDate(now)
          ? { state: SubscriptionState.ACTIVE, expiredAt: null }
          : {}),
      },
    });
  }
};

// The start of a sale is immutable, so an unconfirmed one keeps its moved
// days here. A pause that ends early can bring one sold meanwhile below zero.
export const writeSaleMoves = async (
  transaction: Transaction,
  loaded: LoadedHealthPause,
  movedSales: readonly HealthPauseSale[],
  input: { pauseId: string; current: StoredHealthPause | null },
): Promise<void> => {
  for (const base of loaded.facts.sales) {
    const { startsOn } = movedSales.find((sale) => sale.id === base.id) ?? base;
    const change = civilDaysBetween(loaded.saleStarts.get(base.id)!, startsOn);
    if (change === 0) continue;
    const existing = input.current?.saleMoves.find(
      (move) => (move.paymentId ?? move.purchaseIntentId) === base.id,
    );
    if (existing === undefined) {
      await transaction.healthPauseSaleMove.create({
        data: {
          healthPauseId: input.pauseId,
          ...(base.kind === 'purchase_intent'
            ? { purchaseIntentId: base.id }
            : { paymentId: base.id }),
          days: change,
        },
      });
    } else {
      await transaction.healthPauseSaleMove.update({
        where: { id: existing.id },
        data: { days: { increment: change } },
      });
    }
  }
};
