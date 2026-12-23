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
  findFounderToRecover,
  recoverFounderPlace,
} from '../health-pause/recover-founder';
import { cutSubscription } from './prisma-start-date-allocation';

type Transaction = Prisma.TransactionClient;

type Cut = { previousEndsOn: string; endsOn: string; expired: boolean };

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const isCut = (value: unknown): value is Cut =>
  typeof value === 'object' &&
  value !== null &&
  typeof (value as Cut).previousEndsOn === 'string' &&
  typeof (value as Cut).endsOn === 'string' &&
  typeof (value as Cut).expired === 'boolean';

const daysCut = ({ previousEndsOn, endsOn }: Cut): number =>
  Math.round((Date.parse(previousEndsOn) - Date.parse(endsOn)) / 86_400_000);

/**
 * A sale over a plan with no classes left, or over a courtesy, ends that one
 * the day before it starts (booking ADR-0005). Voiding the sale gives back
 * the days it cut (owner 2026-12-22): they are added to the end the plan has
 * now, so a pause granted since keeps its own days.
 */
export const restorePlansCutBySale = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: { clientId: string; paymentId: string; actor: AuditActor; now: Date },
): Promise<void> => {
  const { clientId, paymentId, actor, now } = input;
  // A closed account's plans stay ended.
  const client = await transaction.client.findFirst({
    where: {
      id: clientId,
      deletedAt: null,
      OR: [{ account: null }, { account: { deletedAt: null } }],
    },
    select: { id: true },
  });
  if (client === null) return;

  const cuts = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'subscription.ended_early',
      targetType: 'subscription',
      correlationId: paymentId,
    },
    select: { targetId: true, metadata: true },
  });
  const asCut = new Map<string, { startsOn: Date; endsOn: Date }>();
  for (const { targetId, metadata } of cuts) {
    if (targetId === null || !isCut(metadata)) continue;
    const plan = await transaction.subscription.findFirst({
      where: {
        id: targetId,
        clientId,
        endedByVoid: false,
        state: metadata.expired
          ? SubscriptionState.EXPIRED
          : SubscriptionState.ACTIVE,
      },
      select: { id: true, startsOn: true, endsOn: true },
    });
    if (plan === null) continue;
    asCut.set(plan.id, { startsOn: plan.startsOn, endsOn: plan.endsOn });
    const endsOn = addCivilDays(plan.endsOn, daysCut(metadata));
    await transaction.subscription.update({
      where: { id: plan.id },
      data: { endsOn, state: SubscriptionState.ACTIVE, expiredAt: null },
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
    await stopBeforeNextPlan(transaction, { ...input, plan });
  }
  if (asCut.size > 0) {
    await recoverFounderLostByCut(
      transaction,
      recordNotification,
      input,
      asCut,
    );
  }
};

// Her founder place comes back only when it was the cut days that cost it:
// with them still missing, she would not recover it.
const recoverFounderLostByCut = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: { clientId: string; paymentId: string; actor: AuditActor; now: Date },
  asCut: ReadonlyMap<string, { startsOn: Date; endsOn: Date }>,
): Promise<void> => {
  const { clientId, paymentId, actor, now } = input;
  const plans = await transaction.subscription.findMany({
    where: { clientId, endedByVoid: false },
    select: { id: true, startsOn: true, endsOn: true },
  });
  const before = { clientId, now, plans, planDates: asCut };
  if ((await findFounderToRecover(transaction, before)) !== null) return;
  await recoverFounderPlace(transaction, recordNotification, {
    clientId,
    now,
    plans,
    planDates: new Map(),
    correlationId: paymentId,
    actor: { accountId: actor.accountId, audit: actor },
  });
};

// Another plan sold since keeps its days. It is written as that sale's own
// cut, so voiding it later gives the rest back.
const stopBeforeNextPlan = async (
  transaction: Transaction,
  input: {
    clientId: string;
    paymentId: string;
    actor: AuditActor;
    now: Date;
    plan: { id: string; startsOn: Date };
  },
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
