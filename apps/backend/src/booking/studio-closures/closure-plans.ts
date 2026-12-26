import type { Prisma } from '../../generated/prisma/client';
import {
  FreezeState,
  PaymentState,
  PurchaseIntentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import { addCivilDays } from '../../time/bolivia-time';
import { daysFrom } from '../health-pause/later-plans';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import type { PaidDays } from '../health-pause/keep-paid-days';
import { readOpenSales } from '../health-pause/open-sales';
import { carryPausesAhead } from '../payments/carry-pauses-ahead';
import { moveSalesPastPauses } from '../payments/move-sales-past-pauses';
import {
  givePaidDaysBack,
  readPaidDays,
} from '../payments/paid-days-of-client';
import { cutSubscription } from '../payments/prisma-start-date-allocation';
import type { BranchClosure } from './closure-agenda';
import { readSpentPlans } from './read-spent-plans';
import { closePlans, daysToGive, type ClosedPlans } from './close-plans';
import { daysOf, type CivilRange, type ClosedDays } from './closed-days';
import { movePlans } from './move-plans';
import { readClosedDays } from './read-closed-days';

type Transaction = Prisma.TransactionClient;

export type ClosureOfClient = ClosedPlans & {
  clientId: string;
  /** Where each sale would start today, by its key. */
  saleStarts: ReadonlyMap<string, Date>;
};

export type ClosureOfPlans = {
  /** Days no earlier closure had given; none when the Plans gain nothing. */
  daysToAdd: number;
  clients: ClosureOfClient[];
  /** The days already closed before it. */
  closedBefore: ClosedDays;
};

// Few have one, so the rest are not asked one by one.
const clientsWithUnconfirmedSales = async (
  transaction: Transaction,
  now: Date,
): Promise<ReadonlySet<string>> => {
  const select = { clientId: true } as const;
  const [payments, intents] = await Promise.all([
    transaction.payment.findMany({
      where: { state: PaymentState.PENDING, kind: 'PLAN' },
      select,
    }),
    transaction.purchaseIntent.findMany({
      where: { state: PurchaseIntentState.OPEN, expiresAt: { gt: now } },
      select,
    }),
  ]);
  return new Set([...payments, ...intents].map(({ clientId }) => clientId));
};

const groupByClient = <Row extends { clientId: string }>(
  rows: readonly Row[],
): Map<string, Row[]> => {
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const group = groups.get(row.clientId);
    if (group === undefined) groups.set(row.clientId, [row]);
    else group.push(row);
  }
  return groups;
};

// Her pauses of those days, for health or asked for by her.
const loadPausedDays = async (
  transaction: Transaction,
  range: CivilRange,
): Promise<(clientId: string) => ReadonlySet<number>> => {
  const where = {
    deletedAt: null,
    startsOn: { lte: range.endsOn },
    endsOn: { gte: range.startsOn },
  };
  const select = { clientId: true, startsOn: true, endsOn: true } as const;
  const [pauses, freezes] = await Promise.all([
    transaction.healthPause.findMany({ where, select }),
    transaction.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    }),
  ]);
  const byClient = groupByClient([...pauses, ...freezes]);
  return (clientId) => new Set((byClient.get(clientId) ?? []).flatMap(daysOf));
};

/** What giving the closed days back does to every Client's Plans. */
export const decideClosureOfPlans = async (
  transaction: Transaction,
  closure: BranchClosure,
  now: Date,
): Promise<ClosureOfPlans> => {
  const before = await readClosedDays(transaction);
  const added = daysToGive(closure, before);
  if (added.length === 0) {
    return { daysToAdd: 0, clients: [], closedBefore: before };
  }
  const after: ClosedDays = new Set([...before, ...added]);
  const plans = await transaction.subscription.findMany({
    where: {
      state: SubscriptionState.ACTIVE,
      endedByVoid: false,
      endsOn: { gte: new Date(added[0]) },
      client: { deletedAt: null },
    },
    orderBy: [{ clientId: 'asc' }, { startsOn: 'asc' }],
    select: { id: true, clientId: true, startsOn: true, endsOn: true },
  });
  const pausedDaysOf = await loadPausedDays(transaction, closure);
  const spent = await readSpentPlans(transaction, closure, now);
  const selling = await clientsWithUnconfirmedSales(transaction, now);
  const clients: ClosureOfClient[] = [];
  for (const [clientId, own] of groupByClient(plans)) {
    const facts = {
      plans: own.map((plan) => ({ ...plan, spent: spent.has(plan.id) })),
      paused: pausedDaysOf(clientId),
      before,
      after,
    };
    // The sales are asked for only when something moves.
    const { plans: moved, cuts } = closePlans({ ...facts, sales: [] });
    if (moved.length === 0 && cuts.length === 0) continue;
    const sales = selling.has(clientId)
      ? await readOpenSales(transaction, clientId, now)
      : [];
    clients.push({
      clientId,
      ...closePlans({ ...facts, sales }),
      saleStarts: new Map(sales.map((sale) => [sale.id, sale.startsOn])),
    });
  }
  return { daysToAdd: added.length, clients, closedBefore: before };
};

export const plansGainingDays = ({ clients }: ClosureOfPlans): number =>
  clients.flatMap(({ plans }) => plans).filter(({ gained }) => gained > 0)
    .length;

export const writeClosureOfPlans = async (
  transaction: Transaction,
  studioClosureId: string,
  { clients, closedBefore }: ClosureOfPlans,
  actor: AuditActor,
  now: Date,
): Promise<void> => {
  const paused = await clientsPausedAhead(transaction, clients, now);
  const paidDays = new Map<string, PaidDays>();
  for (const clientId of paused) {
    paidDays.set(
      clientId,
      await readPaidDays(transaction, clientId, closedBefore),
    );
  }
  const moves: Prisma.StudioClosureMoveCreateManyInput[] = [];
  for (const { plans, sales, saleStarts } of clients) {
    for (const { id, moved } of plans) {
      if (moved > 0)
        moves.push({ studioClosureId, subscriptionId: id, days: moved });
    }
    for (const { id, kind, startsOn } of sales) {
      const days = daysFrom(saleStarts.get(id)!, startsOn);
      if (days <= 0) continue;
      moves.push({
        studioClosureId,
        days,
        ...(kind === 'payment' ? { paymentId: id } : { purchaseIntentId: id }),
      });
    }
  }
  const plans = clients.flatMap((client) => client.plans);
  await movePlans(transaction, plans, now);
  await transaction.studioClosureMove.createMany({ data: moves });
  for (const cut of clients.flatMap((client) => client.cuts)) {
    await cutSpentPlan(transaction, studioClosureId, cut, actor, now);
  }
  for (const [clientId, before] of paidDays) {
    const gained = await carryPausesAhead(transaction, {
      clientId,
      actor,
      now,
    });
    await moveSalesPastPauses(transaction, {
      clientId,
      gained,
      cause: { studioClosureId },
      now,
    });
    await givePaidDaysBack(transaction, { clientId, actor, now }, before);
  }
};

// Few have a pause still to start, so the rest are not asked one by one.
const clientsPausedAhead = async (
  transaction: Transaction,
  clients: readonly ClosureOfClient[],
  now: Date,
): Promise<ReadonlySet<string>> => {
  const where = {
    clientId: { in: clients.map(({ clientId }) => clientId) },
    deletedAt: null,
    startsOn: { gt: now },
  };
  const select = { clientId: true } as const;
  const [pauses, freezes] = await Promise.all([
    transaction.healthPause.findMany({ where, select }),
    transaction.freeze.findMany({
      where: { ...where, state: FreezeState.APPROVED },
      select,
    }),
  ]);
  return new Set([...pauses, ...freezes].map(({ clientId }) => clientId));
};

// Written as the next sale's own cut: voiding it gives these days back, and a
// class that returns to the spent Plan passes to the next one (ADR-0023).
const cutSpentPlan = async (
  transaction: Transaction,
  studioClosureId: string,
  { id, fullEndsOn, nextId, nextStartsOn }: ClosedPlans['cuts'][number],
  actor: AuditActor,
  now: Date,
): Promise<void> => {
  const { paymentId } = await transaction.subscription.findUniqueOrThrow({
    where: { id: nextId },
    select: { paymentId: true },
  });
  await transaction.subscription.update({
    where: { id },
    data: { endsOn: fullEndsOn },
  });
  await cutSubscription(transaction, {
    subscriptionId: id,
    startsOn: nextStartsOn,
    endsOn: addCivilDays(nextStartsOn, -1),
    actor,
    now,
    paymentId: paymentId ?? studioClosureId,
    keepsPausedDays: true,
  });
};
