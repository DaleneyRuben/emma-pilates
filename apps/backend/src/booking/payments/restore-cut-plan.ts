import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  SubscriptionState,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuditActor } from '../../system-identity/authentication/audit-actor';
import { addCivilDays } from '../../time/bolivia-time';
import {
  addOpenDays,
  openDaysIn,
  type ClosedDays,
} from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
import {
  findFounderToRecover,
  recoverFounderPlace,
} from '../health-pause/recover-founder';
import { cutSubscription } from './prisma-start-date-allocation';

type Transaction = Prisma.TransactionClient;

type VoidedCut = {
  clientId: string;
  paymentId: string;
  actor: AuditActor;
  now: Date;
};

/** The dates the cut plans had before the void. */
export type CutPlans = ReadonlyMap<string, { startsOn: Date; endsOn: Date }>;

type Cut = { previousEndsOn: string; endsOn: string; expired: boolean };

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const isCut = (value: unknown): value is Cut =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Cut).previousEndsOn === 'string' &&
  typeof (value as Cut).endsOn === 'string' &&
  typeof (value as Cut).expired === 'boolean';

const daysCut = (cut: Cut, closedThen: ClosedDays): number =>
  openDaysIn(
    {
      startsOn: addCivilDays(new Date(cut.endsOn), 1),
      endsOn: new Date(cut.previousEndsOn),
    },
    closedThen,
  );

/**
 * A sale over a plan with no classes left, or over a courtesy, ends that one
 * the day before it starts (booking ADR-0005). Voiding the sale gives back
 * the days it cut (owner 2026-12-22): they are added to the end the plan has
 * now, so a pause granted since keeps its own days.
 */
export const restorePlansCutBySale = async (
  transaction: Transaction,
  input: VoidedCut,
  /** Days its pauses gained or lost since the cut, by plan. */
  changedSince: ReadonlyMap<string, number> = new Map(),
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

  const cuts = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'subscription.ended_early',
      targetType: 'subscription',
      correlationId: paymentId,
    },
    select: { targetId: true, metadata: true, occurredAt: true },
  });
  const closedDays = await readClosedDays(transaction);
  for (const { targetId, metadata, occurredAt } of cuts) {
    if (targetId === null || !isCut(metadata)) continue;
    const plan = await transaction.subscription.findFirst({
      where: {
        id: targetId,
        clientId,
        endedByVoid: false,
      },
      select: { id: true, startsOn: true, endsOn: true, state: true },
    });
    if (plan === null) continue;
    // A courtesy replaced it since: it stays ended, with its days back for
    // the day that courtesy is voided too.
    const replaced =
      !metadata.expired && plan.state === SubscriptionState.EXPIRED;
    // A closure may have cut it again under the same sale: its pauses are
    // counted once, and what she had is the end before the first is undone.
    const pausesChanged = asCut.has(plan.id)
      ? 0
      : (changedSince.get(plan.id) ?? 0);
    if (!asCut.has(plan.id)) {
      asCut.set(plan.id, { startsOn: plan.startsOn, endsOn: plan.endsOn });
    }
    // Days the studio closed since are not days the sale cut.
    const cutDays = daysCut(
      metadata,
      await readClosedDays(transaction, occurredAt),
    );
    const endsOn = addOpenDays(
      plan.endsOn,
      cutDays + pausesChanged,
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
          revived: metadata.expired,
          paymentId,
        },
      },
    });
    if (!replaced) await stopBeforeNextPlan(transaction, { ...input, plan });
  }
  return asCut;
};

// Her founder place comes back only when it was the cut days that cost it:
// she lost it after this sale, and with them still missing she would not
// recover it.
export const recoverFounderLostByCut = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: VoidedCut,
  asCut: CutPlans,
): Promise<void> => {
  if (asCut.size === 0) return;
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
  if (lost === null || lost.lostAt <= (sale.decidedAt ?? sale.createdAt)) {
    return;
  }
  const before = { ...whole, planDates: asCut };
  if ((await findFounderToRecover(transaction, before)) !== null) return;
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
