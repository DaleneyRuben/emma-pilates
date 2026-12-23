import type { Prisma } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { noClosedDays, openDaysIn } from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
import {
  loadHealthPauseFacts,
  type LoadedHealthPause,
} from '../health-pause/load-health-pause';
import {
  daysFrom,
  laterPaidPlans,
  movePlans,
  moveSales,
} from '../health-pause/later-plans';
import {
  planHealthPauseRemoval,
  type HealthPauseDates,
  type HealthPauseReturn,
} from '../health-pause/plan-health-pause';
import {
  bookingsInsideFreeze,
  describeCancellations,
  type FreezeCancelledBooking,
} from './freeze-cancellations';
import { endWithFreeze } from './freeze';
import { PaymentRuleError } from './payment-errors';

type Transaction = Prisma.TransactionClient;

type Move = {
  id: string;
  target:
    | { subscriptionId: string }
    | { paymentId: string }
    | { purchaseIntentId: string };
  before: Date;
  after: Date;
  /** Only for a plan: a sale has no end yet. */
  endsOn?: Date;
};

export type FreezeMoves = {
  /** In order: the first one is what she has next. */
  moves: Move[];
  /** Classes of a later plan on days it no longer covers. */
  uncovered: HealthPauseReturn[];
  loaded: LoadedHealthPause;
};

/**
 * What an approval moves after the frozen plan (booking ADR-0010), with the
 * same rule as a health pause. The review asks it too, before anybody
 * decides.
 */
export const decideFreezeMoves = async (
  transaction: Transaction,
  input: {
    clientId: string;
    subscriptionId: string;
    freeze: HealthPauseDates;
    extendedEndsOn: Date;
    now: Date;
  },
): Promise<FreezeMoves> => {
  const { subscriptionId, extendedEndsOn, now } = input;
  const loaded = await loadHealthPauseFacts(transaction, {
    clientId: input.clientId,
    since: boliviaDate(now),
    now,
    current: null,
  });
  const { plans, sales, classes } = loaded.facts;
  const frozen = plans.find((plan) => plan.id === subscriptionId);
  if (frozen === undefined) return { moves: [], uncovered: [], loaded };
  const none = () => 0;
  const closed = loaded.facts.closedDays ?? noClosedDays;
  const later = movePlans(
    plans,
    {
      startsOn: frozen.startsOn,
      endsOn: extendedEndsOn,
      gained: openDaysIn(input.freeze, closed),
    },
    { now: none, before: none, moved: none },
    closed,
  );
  const movedSales = moveSales(
    sales,
    later.saleFollows,
    later.plans.at(-1)?.endsOn ?? extendedEndsOn,
    closed,
  );
  const dates = new Map<string, HealthPauseDates>([
    ...later.plans.map((plan) => [plan.id, plan] as const),
    [subscriptionId, { startsOn: frozen.startsOn, endsOn: extendedEndsOn }],
  ]);
  const moves = [
    ...later.plans.map((plan): Move => ({
      id: plan.id,
      target: { subscriptionId: plan.id },
      before: loaded.stored.get(plan.id)!.startsOn,
      after: plan.startsOn,
      endsOn: plan.endsOn,
    })),
    ...movedSales.map((sale): Move => ({
      id: sale.id,
      target:
        sale.kind === 'payment'
          ? { paymentId: sale.id }
          : { purchaseIntentId: sale.id },
      before: loaded.saleStarts.get(sale.id)!,
      after: sale.startsOn,
    })),
  ].filter((move) => move.after.getTime() !== move.before.getTime());
  return {
    loaded,
    moves: moves.sort(
      (one, other) => one.before.getTime() - other.before.getTime(),
    ),
    uncovered: planHealthPauseRemoval({
      now,
      classes,
      plans: plans.map((plan) => ({ ...plan, ...dates.get(plan.id) })),
    }),
  };
};

/** Moving a plan with a pause of its own could leave the pause before it. */
export const refuseWhenNextPlanIsPaused = (
  { loaded }: FreezeMoves,
  subscriptionId: string,
): void => {
  const { plans, freezes, otherPauses, now } = loaded.facts;
  const frozen = plans.find((plan) => plan.id === subscriptionId);
  if (frozen === undefined) return;
  const later = new Set(
    laterPaidPlans(plans, frozen.startsOn).map((plan) => plan.id),
  );
  const today = boliviaDate(now);
  const paused = [
    ...freezes.filter((freeze) => freeze.state === 'approved'),
    ...otherPauses,
  ].some(
    (pause) =>
      pause.subscriptionId !== undefined &&
      later.has(pause.subscriptionId) &&
      pause.endsOn >= today,
  );
  if (paused) {
    throw new PaymentRuleError(
      'freeze_next_plan_paused',
      'Su próximo plan ya tiene una pausa. Por eso no se puede aprobar esta.',
    );
  }
};

export const writeFreezeMoves = async (
  transaction: Transaction,
  freezeId: string,
  moves: readonly Move[],
): Promise<void> => {
  for (const move of moves) {
    if (move.endsOn !== undefined) {
      await transaction.subscription.update({
        where: { id: move.id },
        data: { startsOn: move.after, endsOn: move.endsOn },
      });
    }
    await transaction.freezeMove.create({
      data: {
        freezeId,
        ...move.target,
        days: daysFrom(move.before, move.after),
      },
    });
  }
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

export type NextPlanStart = {
  nextPlanStartsOn?: string;
  nextPlanStartsOnAfter?: string;
};

export const nextPlanStartOf = ({ moves }: FreezeMoves): NextPlanStart =>
  moves.length === 0
    ? {}
    : {
        nextPlanStartsOn: civil(moves[0].before),
        nextPlanStartsOnAfter: civil(moves[0].after),
      };

export type FreezeEffects = NextPlanStart & {
  /** Every Booking the approval cancels, in this plan or in the next one. */
  cancelledBookings?: FreezeCancelledBooking[];
};

/** What approving a request still to decide would do, worked out the same. */
export const readFreezeEffects = async (
  transaction: Transaction,
  freezeId: string,
  now: Date,
): Promise<FreezeEffects> => {
  const freeze = await transaction.freeze.findFirst({
    where: { id: freezeId, state: FreezeState.REQUESTED, deletedAt: null },
    select: {
      clientId: true,
      subscriptionId: true,
      startsOn: true,
      endsOn: true,
      subscription: { select: { endsOn: true } },
    },
  });
  if (freeze === null) return {};
  const following = await decideFreezeMoves(transaction, {
    clientId: freeze.clientId,
    subscriptionId: freeze.subscriptionId,
    freeze,
    extendedEndsOn: endWithFreeze(
      freeze.subscription.endsOn,
      freeze,
      await readClosedDays(transaction),
    ),
    now,
  });
  const inside = await bookingsInsideFreeze(transaction, { ...freeze, now });
  return {
    ...nextPlanStartOf(following),
    cancelledBookings: await describeCancellations(transaction, [
      ...inside,
      ...following.uncovered,
    ]),
  };
};
