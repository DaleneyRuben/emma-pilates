import type { Prisma } from '../../generated/prisma/client';
import {
  FreezeState,
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { netAllowanceClasses } from '../commands/net-allowance';
import { daysToFollow, laterPaidPlans, movedByFreezes } from './later-plans';
import { loadFreezeMoves } from './load-freeze-moves';
import { loadHealthPauseClasses } from './load-health-pause-classes';
import type {
  HealthPauseFacts,
  HealthPauseFreeze,
  HealthPausePlan,
  HealthPauseSale,
} from './plan-health-pause';
import {
  gainedDays,
  lostFreezes,
  pausedDays,
  stillShortened,
  unusedDays,
  withdrawnFreezes,
  type StoredHealthPause,
} from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

export type SaleKey = { paymentId: string } | { purchaseIntentId: string };

export type LoadedPlan = {
  /** As stored now, before anything is taken off. */
  startsOn: Date;
  endsOn: Date;
};

export type LoadedHealthPause = {
  facts: HealthPauseFacts;
  stored: ReadonlyMap<string, LoadedPlan>;
  /** Where each unconfirmed sale starts today, moves included. */
  saleStarts: ReadonlyMap<string, Date>;
  sessionOf: ReadonlyMap<string, string>;
};

const saleKey = (payment: {
  id: string;
  purchaseIntentId: string | null;
}): SaleKey =>
  payment.purchaseIntentId === null
    ? { paymentId: payment.id }
    : { purchaseIntentId: payment.purchaseIntentId };

export const saleId = (sale: SaleKey): string =>
  'paymentId' in sale ? sale.paymentId : sale.purchaseIntentId;

const loadPlans = async (
  transaction: Transaction,
  clientId: string,
  current: StoredHealthPause | null,
) => {
  const rows = await transaction.subscription.findMany({
    where: { clientId, endedByVoid: false },
    orderBy: [{ startsOn: 'asc' }, { createdAt: 'asc' }],
    select: {
      id: true,
      startsOn: true,
      endsOn: true,
      state: true,
      remainingClassAllowance: true,
      allowanceAdjustments: {
        where: { deletedAt: null },
        select: { classes: true },
      },
      guestPasses: { where: { deletedAt: null }, select: { id: true } },
      payment: {
        select: {
          id: true,
          purchaseIntentId: true,
          method: true,
          observations: { where: { endedAt: null }, select: { id: true } },
        },
      },
    },
  });
  // A renewal that starts the day the plan before it did leaves that one
  // expired with its whole term written: it never covered those days.
  const live = rows.filter(
    (row, index) =>
      row.state === SubscriptionState.ACTIVE ||
      !rows
        .slice(index + 1)
        .some((later) => later.startsOn.getTime() === row.startsOn.getTime()),
  );
  const freezeMoves = await loadFreezeMoves(
    transaction,
    clientId,
    new Map(
      rows.flatMap((row) =>
        row.payment === null ? [] : [[saleId(saleKey(row.payment)), row.id]],
      ),
    ),
  );
  const kindOf = (row: (typeof rows)[number]): HealthPausePlan['kind'] => {
    if (row.guestPasses.length > 0) return 'guest_pass';
    return row.payment !== null && row.payment.method !== PaymentMethod.COURTESY
      ? 'paid'
      : 'courtesy';
  };
  const pausedPlanStart = rows.find(
    (row) => row.id === current?.subscriptionId,
  )?.startsOn;
  // A plan bought during the pause already counts its days, so every later
  // plan goes back what it followed, whenever it was sold.
  const followed =
    current === null || pausedPlanStart === undefined
      ? null
      : daysToFollow(
          laterPaidPlans(
            live.map((row) => ({
              id: row.id,
              startsOn: row.startsOn,
              kind: kindOf(row),
            })),
            pausedPlanStart,
          ).map((plan) => plan.id),
          gainedDays(current),
          (id) =>
            unusedDays(current, 'shortened', id) +
            unusedDays(current, 'withdrawn', id),
          movedByFreezes(freezeMoves, new Set(lostFreezes(current))),
        );
  const stored = new Map<string, LoadedPlan>();
  const plans = live.map((row): HealthPausePlan => {
    stored.set(row.id, { startsOn: row.startsOn, endsOn: row.endsOn });
    const returned = (current?.returnedClasses ?? []).filter(
      (item) =>
        item.cause !== 'cancelled' && item.booking.subscriptionId === row.id,
    );
    const moved = followed?.plans.get(row.id) ?? 0;
    const shortened =
      current === null ? 0 : unusedDays(current, 'shortened', row.id);
    return {
      id: row.id,
      kind: kindOf(row),
      startsOn: addCivilDays(row.startsOn, -moved),
      endsOn: addCivilDays(
        row.endsOn,
        current?.subscriptionId === row.id
          ? shortened - pausedDays(current)
          : shortened - moved,
      ),
      held: (row.payment?.observations.length ?? 0) > 0,
      classesLeft:
        row.remainingClassAllowance +
        netAllowanceClasses(row.allowanceAdjustments) -
        returned.length,
    };
  });
  return {
    plans,
    stored,
    freezeMoves,
    saleFollowed: (id: string) => followed?.sale(id) ?? 0,
  };
};

const loadFreezes = async (
  transaction: Transaction,
  clientId: string,
  current: StoredHealthPause | null,
): Promise<{ freezes: HealthPauseFreeze[]; decidedAt: Set<number> }> => {
  const rows = await transaction.freeze.findMany({
    where: { clientId, deletedAt: null },
    select: {
      id: true,
      subscriptionId: true,
      state: true,
      startsOn: true,
      endsOn: true,
      decidedAt: true,
      healthPauseEffects: {
        where: { stateBefore: FreezeState.APPROVED },
        select: { decidedAtBefore: true },
      },
    },
  });
  const originalEnd = new Map(
    (current?.freezeEffects ?? [])
      .filter((effect) => current !== null && stillShortened(current, effect))
      .map((effect) => [effect.freezeId, effect.endsOnBefore] as const),
  );
  return {
    freezes: rows.flatMap((row): HealthPauseFreeze[] =>
      row.state !== FreezeState.REQUESTED && row.state !== FreezeState.APPROVED
        ? []
        : [
            {
              id: row.id,
              subscriptionId: row.subscriptionId,
              state:
                row.state === FreezeState.APPROVED ? 'approved' : 'requested',
              startsOn: row.startsOn,
              endsOn: originalEnd.get(row.id) ?? row.endsOn,
            },
          ],
    ),
    decidedAt: new Set(
      rows
        .flatMap((row) => [
          row.state === FreezeState.APPROVED ? row.decidedAt : null,
          ...row.healthPauseEffects.map((effect) => effect.decidedAtBefore),
        ])
        .filter((instant): instant is Date => instant !== null)
        .map((instant) => instant.getTime()),
    ),
  };
};

/**
 * Days the health pauses and the approved Freezes moved an unconfirmed sale.
 * A health pause taken off counts too: it left in its own row whatever brings
 * the sale back, also what a Freeze it removed had moved.
 */
export const readSaleMoveDays = async (
  transaction: Transaction,
  sale: SaleKey,
): Promise<number> => {
  const moves = { where: sale, _sum: { days: true } } as const;
  const [forHealth, frozen] = await Promise.all([
    transaction.healthPauseSaleMove.aggregate(moves),
    transaction.freezeMove.aggregate(moves),
  ]);
  return (forHealth._sum.days ?? 0) + (frozen._sum.days ?? 0);
};

const loadSales = async (
  transaction: Transaction,
  clientId: string,
  now: Date,
  current: StoredHealthPause | null,
  followed: (id: string) => number,
): Promise<{ sales: HealthPauseSale[]; saleStarts: Map<string, Date> }> => {
  const [payments, intents] = await Promise.all([
    transaction.payment.findMany({
      where: { clientId, state: PaymentState.PENDING, kind: 'PLAN' },
      select: {
        id: true,
        purchaseIntentId: true,
        startsOn: true,
        createdAt: true,
        purchaseIntent: { select: { createdAt: true } },
      },
    }),
    transaction.purchaseIntent.findMany({
      where: {
        clientId,
        state: PurchaseIntentState.OPEN,
        expiresAt: { gt: now },
      },
      select: { id: true, startsOn: true, createdAt: true },
    }),
  ]);
  const sales = [
    ...payments.map((payment) => ({
      startsOn: payment.startsOn,
      soldAt: payment.purchaseIntent?.createdAt ?? payment.createdAt,
      sale: saleKey(payment),
    })),
    ...intents.map((intent) => ({
      startsOn: intent.startsOn,
      soldAt: intent.createdAt,
      sale: { purchaseIntentId: intent.id },
    })),
  ];
  // One sold before the pause goes back what it was moved; one sold since was
  // given its start with the paused days already in.
  const movedBy = (sale: SaleKey, soldAt: Date): number => {
    if (current === null) return 0;
    if (soldAt >= current.createdAt) return followed(saleId(sale));
    return (
      current.saleMoves.find(
        (move) => (move.purchaseIntentId ?? move.paymentId) === saleId(sale),
      )?.days ?? 0
    );
  };
  const loaded: HealthPauseSale[] = [];
  const soldStart = new Map<string, Date>();
  for (const { sale, soldAt, startsOn } of sales) {
    const days = await readSaleMoveDays(transaction, sale);
    soldStart.set(saleId(sale), addCivilDays(startsOn, days));
    loaded.push({
      id: saleId(sale),
      kind: 'paymentId' in sale ? 'payment' : 'purchase_intent',
      startsOn: addCivilDays(startsOn, days - movedBy(sale, soldAt)),
    });
  }
  return { sales: loaded, saleStarts: soldStart };
};

/**
 * Everything the decision needs, with the effects of `current` taken off.
 * `since` is the earliest first day under discussion.
 */
export const loadHealthPauseFacts = async (
  transaction: Transaction,
  input: {
    clientId: string;
    since: Date;
    now: Date;
    current: StoredHealthPause | null;
  },
): Promise<LoadedHealthPause> => {
  const { clientId, current, now } = input;
  const { plans, stored, freezeMoves, saleFollowed } = await loadPlans(
    transaction,
    clientId,
    current,
  );
  const { freezes, decidedAt } = await loadFreezes(
    transaction,
    clientId,
    current,
  );
  const { classes, sessionOf } = await loadHealthPauseClasses(transaction, {
    clientId,
    since: input.since,
    current,
    freezeDecisions: decidedAt,
  });
  const otherPauses = await transaction.healthPause.findMany({
    where: {
      clientId,
      deletedAt: null,
      ...(current === null ? {} : { id: { not: current.id } }),
    },
    select: { subscriptionId: true, startsOn: true, endsOn: true },
  });
  const { sales, saleStarts } = await loadSales(
    transaction,
    clientId,
    now,
    current,
    saleFollowed,
  );
  return {
    stored,
    saleStarts,
    sessionOf,
    facts: {
      now,
      plans,
      classes,
      sales,
      freezes,
      otherPauses,
      freezeMoves,
      withdrawnFreezes: current === null ? [] : withdrawnFreezes(current),
      withdrawnFreezeDays: new Map(
        current === null
          ? []
          : plans.map((plan) => [
              plan.id,
              unusedDays(current, 'withdrawn', plan.id),
            ]),
      ),
    },
  };
};

/** The day a transfer under review starts, once every pause moved it. */
export const saleStartsOn = async (
  transaction: Transaction,
  payment: { id: string; purchaseIntentId: string | null; startsOn: Date },
): Promise<Date> =>
  addCivilDays(
    payment.startsOn,
    await readSaleMoveDays(transaction, saleKey(payment)),
  );

/**
 * A sale nobody confirmed yet, with the start its plan will have. A Payment
 * already decided keeps the day it was sold for.
 */
export const withMovedStart = async <
  Sale extends { id: string; startsOn: Date; state: string },
>(
  transaction: Transaction,
  sale: Sale & { purchaseIntentId?: string | null },
): Promise<Sale> => {
  if (
    sale.state !== PaymentState.PENDING &&
    sale.state !== PurchaseIntentState.OPEN
  ) {
    return sale;
  }
  const key: SaleKey =
    sale.purchaseIntentId === undefined
      ? { purchaseIntentId: sale.id }
      : saleKey({ id: sale.id, purchaseIntentId: sale.purchaseIntentId });
  return {
    ...sale,
    startsOn: addCivilDays(
      sale.startsOn,
      await readSaleMoveDays(transaction, key),
    ),
  };
};
