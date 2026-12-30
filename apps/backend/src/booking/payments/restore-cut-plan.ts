import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  SubscriptionState,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import { readClosedDays } from '../studio-closures/read-closed-days';
import {
  findFounderToRecover,
  recoverFounderPlace,
} from '../health-pause/recover-founder';
import { cutSubscription } from './prisma-start-date-allocation';
import { endAfterUsableDays, usableDaysIn } from './usable-days';

type Transaction = Prisma.TransactionClient;

type VoidedCut = {
  clientId: string;
  paymentId: string;
  actor: AuditActor;
  now: Date;
};

/** The dates the cut plans had before the void. */
export type CutPlans = ReadonlyMap<string, { startsOn: Date; endsOn: Date }>;

type Cut = {
  previousEndsOn: string;
  endsOn: string;
  expired: boolean;
  /** Missing in the cuts of 1.6.0 and before. */
  usableDays?: number;
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const isCut = (value: unknown): value is Cut =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Cut).previousEndsOn === 'string' &&
  typeof (value as Cut).endsOn === 'string' &&
  typeof (value as Cut).expired === 'boolean';

type CutPlan = { id: string; cut: Cut; usableDays: number };

// A closure may cut the same plan again under the same sale, and a plan a
// free access had cut may be cut again when that one is voided. What she had
// is the most any of them found.
const readCutPlans = async (
  transaction: Transaction,
  paymentId: string,
): Promise<CutPlan[]> => {
  const records = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'subscription.ended_early',
      targetType: 'subscription',
      correlationId: paymentId,
    },
    orderBy: { occurredAt: 'asc' },
    select: { targetId: true, metadata: true, occurredAt: true },
  });
  const plans = new Map<string, CutPlan>();
  for (const { targetId: id, metadata: cut, occurredAt } of records) {
    if (id === null || !isCut(cut)) continue;
    const usableDays =
      cut.usableDays ??
      (await usableDaysThen(transaction, id, cut, occurredAt));
    const known = plans.get(id);
    if (known === undefined || known.usableDays < usableDays) {
      plans.set(id, { id, cut, usableDays });
    }
  }
  return [...plans.values()];
};

const usableDaysThen = async (
  transaction: Transaction,
  id: string,
  cut: Cut,
  occurredAt: Date,
): Promise<number> => {
  const { startsOn } = await transaction.subscription.findUniqueOrThrow({
    where: { id },
    select: { startsOn: true },
  });
  return usableDaysIn(
    transaction,
    { id, startsOn, endsOn: new Date(cut.previousEndsOn) },
    await readClosedDays(transaction, occurredAt),
  );
};

/**
 * A sale over a plan with no classes left, or over a courtesy, ends that one
 * the day before it starts (booking ADR-0005). Voiding the sale gives back
 * the days it cut (owner 2026-12-22): the plan ends where it leaves her the
 * days she could book before, with its pauses and the closed days of today.
 * The pauses the sale took must be back on it by then.
 */
export const restorePlansCutBySale = async (
  transaction: Transaction,
  input: VoidedCut,
): Promise<CutPlans> => {
  const { clientId, paymentId, actor, now } = input;
  const asCut = new Map<string, { startsOn: Date; endsOn: Date }>();
  // A closed account's plans stay ended.
  const client = await transaction.client.findFirst({
    where: {
      id: clientId,
      deletedAt: null,
      OR: [{ account: null }, { account: { deletedAt: null } }],
    },
    select: { id: true },
  });
  if (client === null) return asCut;

  const closedDays = await readClosedDays(transaction);
  for (const { id, cut, usableDays } of await readCutPlans(
    transaction,
    paymentId,
  )) {
    const plan = await transaction.subscription.findFirst({
      where: {
        id,
        clientId,
        endedByVoid: false,
      },
      select: { id: true, startsOn: true, endsOn: true, state: true },
    });
    if (plan === null) continue;
    // A courtesy replaced it since: it stays ended, with its days back for
    // the day that courtesy is voided too.
    const replaced = !cut.expired && plan.state === SubscriptionState.EXPIRED;
    asCut.set(plan.id, { startsOn: plan.startsOn, endsOn: plan.endsOn });
    // One replaced may have got its days back since, from another sale voided.
    const endsOn = await endAfterUsableDays(
      transaction,
      plan,
      Math.max(usableDays, await usableDaysIn(transaction, plan, closedDays)),
      closedDays,
    );
    await transaction.subscription.update({
      where: { id: plan.id },
      data: replaced
        ? { endsOn }
        : { endsOn, state: SubscriptionState.ACTIVE, expiredAt: null },
    });
    await transaction.auditRecord.create({
      data: {
        actionCode: 'subscription.end_restored',
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: actor.accountId,
        actorRole: actor.role,
        impersonationId: actor.impersonationId,
        targetType: 'subscription',
        targetId: plan.id,
        correlationId: paymentId,
        occurredAt: now,
        metadata: {
          clientId,
          previousEndsOn: civil(plan.endsOn),
          endsOn: civil(endsOn),
          revived: cut.expired,
          paymentId,
        },
      },
    });
    if (!replaced) await stopBeforeNextPlan(transaction, { ...input, plan });
  }
  return asCut;
};

// Her founder place comes back only when this sale cost it: by starting too
// late, so she lost it with the sale itself; or by the days it cut, so she
// lost it afterwards and with them still missing she would not recover it.
export const recoverFounderLostBySale = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: VoidedCut,
  asCut: CutPlans,
): Promise<void> => {
  const { clientId, paymentId, actor, now } = input;
  const plans = await transaction.subscription.findMany({
    where: { clientId, endedByVoid: false },
    select: { id: true, startsOn: true, endsOn: true },
  });
  const sale = await transaction.payment.findUniqueOrThrow({
    where: { id: paymentId },
    select: { decidedAt: true, createdAt: true },
  });
  const whole = { clientId, now, plans, planDates: new Map() };
  const lost = await findFounderToRecover(transaction, whole);
  const soldAt = sale.decidedAt ?? sale.createdAt;
  if (lost === null || lost.lostAt < soldAt) return;
  if (lost.lostAt > soldAt) {
    const before = { ...whole, planDates: asCut };
    if ((await findFounderToRecover(transaction, before)) !== null) return;
  }
  await recoverFounderPlace(transaction, recordNotification, {
    ...whole,
    correlationId: paymentId,
    actor: { accountId: actor.accountId, audit: actor },
  });
};

// Another plan sold since keeps its days. It is written as that sale's own
// cut, so voiding it later gives the rest back.
const stopBeforeNextPlan = async (
  transaction: Transaction,
  input: VoidedCut & { plan: { id: string; startsOn: Date } },
): Promise<void> => {
  const { plan } = input;
  const next = await transaction.subscription.findFirst({
    where: {
      clientId: input.clientId,
      id: { not: plan.id },
      endedByVoid: false,
      // One replaced on the day this one started came before it.
      OR: [
        { startsOn: { gt: plan.startsOn } },
        { startsOn: plan.startsOn, state: SubscriptionState.ACTIVE },
      ],
    },
    orderBy: [{ startsOn: 'asc' }, { id: 'asc' }],
    select: { startsOn: true, paymentId: true },
  });
  if (next === null) return;
  await cutSubscription(transaction, {
    subscriptionId: plan.id,
    startsOn: next.startsOn,
    endsOn: addCivilDays(next.startsOn, -1),
    actor: input.actor,
    now: input.now,
    paymentId: next.paymentId ?? input.paymentId,
  });
};
