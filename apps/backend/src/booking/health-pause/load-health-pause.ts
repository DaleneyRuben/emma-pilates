import type { Prisma } from '../../generated/prisma/client';
import {
  FreezeState,
  PaymentMethod,
  SubscriptionState,
} from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import {
  addOpenDays,
  addOpenDaysToStart,
  endAfterOpenDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { startAfterOpening } from '../payments/opening-date-moves';
import { netAllowanceClasses } from '../commands/net-allowance';
import { daysToFollow, laterPaidPlans, movedByFreezes } from './later-plans';
import { loadFreezeMoves, loadSoldWithoutFreeze } from './load-freeze-moves';
import { loadHealthPauseClasses } from './load-health-pause-classes';
import {
  loadUnconfirmedSales,
  saleId,
  saleKey,
  soldAtOf,
  type SaleKey,
  type UnconfirmedSale,
} from './load-unconfirmed-sales';
import { readSaleMoveDays } from './sale-starts';
import type {
  HealthPauseFacts,
  HealthPauseFreeze,
  HealthPausePlan,
  HealthPauseSale,
} from './plan-health-pause';
import {
  addedDays,
  gainedDays,
  lostFreezes,
  stillShortened,
  unusedDays,
  withdrawnFreezes,
  type StoredHealthPause,
} from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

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

const loadPlans = async (
  transaction: Transaction,
  clientId: string,
  current: StoredHealthPause | null,
  sales: readonly UnconfirmedSale[],
  closed: ClosedDays,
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
          createdAt: true,
          purchaseIntent: { select: { createdAt: true } },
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
  const moves = await loadFreezeMoves(
    transaction,
    clientId,
    new Map(
      rows.flatMap((row) =>
        row.payment === null ? [] : [[saleId(saleKey(row.payment)), row.id]],
      ),
    ),
  );
  const freezeMoves = [
    ...moves,
    ...(await loadSoldWithoutFreeze(transaction, clientId, [
      ...rows.flatMap(({ id, payment }) =>
        payment === null ? [] : [{ id, soldAt: soldAtOf(payment) }],
      ),
      ...sales.map(({ sale, soldAt }) => ({ id: saleId(sale), soldAt })),
    ])),
  ];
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
          gainedDays(current, closed),
          (id) =>
            unusedDays(current, 'shortened', id, closed) +
            unusedDays(current, 'withdrawn', id, closed),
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
      current === null ? 0 : unusedDays(current, 'shortened', row.id, closed);
    const startsOn = addOpenDaysToStart(row.startsOn, -moved, closed);
    return {
      id: row.id,
      kind: kindOf(row),
      startsOn,
      endsOn:
        current?.subscriptionId === row.id
          ? addOpenDays(
              row.endsOn,
              shortened - addedDays(current, closed),
              closed,
            )
          : moved === 0 && shortened === 0
            ? row.endsOn
            : endAfterOpenDays(
                startsOn,
                openDaysIn(row, closed) + shortened,
                closed,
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

const loadSales = async (
  transaction: Transaction,
  sales: readonly UnconfirmedSale[],
  current: StoredHealthPause | null,
  followed: (id: string) => number,
  plans: readonly HealthPausePlan[],
  closed: ClosedDays,
): Promise<{ sales: HealthPauseSale[]; saleStarts: Map<string, Date> }> => {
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
  const lastEnd = plans.reduce<Date | null>(
    (last, { endsOn }) => (last === null || endsOn > last ? endsOn : last),
    null,
  );
  // A closure may have taken over days this pause had moved the sale, so what
  // it goes back is what it follows today. It was sold for no earlier day,
  // and it never lands inside one of her plans.
  const withClosures = (sale: SaleKey, soldFor: Date, start: Date): Date => {
    const back = addOpenDaysToStart(start, -followed(saleId(sale)), closed);
    return [
      soldFor,
      ...(lastEnd === null ? [] : [addCivilDays(lastEnd, 1)]),
    ].reduce((latest, day) => (day > latest ? day : latest), back);
  };
  const loaded: HealthPauseSale[] = [];
  const soldStart = new Map<string, Date>();
  for (const { sale, soldAt, startsOn } of sales) {
    const days = await readSaleMoveDays(transaction, sale);
    soldStart.set(
      saleId(sale),
      await startAfterOpening(transaction, sale, addCivilDays(startsOn, days)),
    );
    const moved = movedBy(sale, soldAt);
    loaded.push({
      id: saleId(sale),
      kind: 'paymentId' in sale ? 'payment' : 'purchase_intent',
      startsOn: await startAfterOpening(
        transaction,
        sale,
        closed.size === 0 || moved === 0
          ? addCivilDays(startsOn, days - moved)
          : withClosures(sale, startsOn, addCivilDays(startsOn, days)),
        // The plan it follows, without this pause too.
        new Map(plans.map((plan) => [plan.id, plan])),
      ),
    });
  }
  return { sales: loaded, saleStarts: soldStart };
};

// One that lay whole beyond the cut gave its days to no plan. Brought nearer,
// it gives them to the renewal and still none to the plan that was cut. With
// more plans behind it they count as those of a new pause.
const absorbedBy = (
  current: StoredHealthPause | null,
  plans: readonly HealthPausePlan[],
  stored: ReadonlyMap<string, LoadedPlan>,
): Pick<HealthPauseFacts, 'absorbed'> => {
  if (current === null || current.absorbedDays === 0) return {};
  const { subscriptionId: planId, absorbedDays } = current;
  const cut = stored.get(planId)!;
  if (current.startsOn <= cut.endsOn) {
    return { absorbed: { planId, days: absorbedDays } };
  }
  return laterPaidPlans(plans, cut.startsOn).length === 1
    ? { absorbed: { planId, days: Infinity } }
    : {};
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
  const closedDays = await readClosedDays(transaction);
  const unconfirmed = await loadUnconfirmedSales(transaction, clientId, now);
  const { plans, stored, freezeMoves, saleFollowed } = await loadPlans(
    transaction,
    clientId,
    current,
    unconfirmed,
    closedDays,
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
    unconfirmed,
    current,
    saleFollowed,
    plans,
    closedDays,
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
      closedDays,
      ...absorbedBy(current, plans, stored),
      withdrawnFreezes: current === null ? [] : withdrawnFreezes(current),
      withdrawnFreezeDays: new Map(
        current === null
          ? []
          : plans.map((plan) => [
              plan.id,
              unusedDays(current, 'withdrawn', plan.id, closedDays),
            ]),
      ),
    },
  };
};
