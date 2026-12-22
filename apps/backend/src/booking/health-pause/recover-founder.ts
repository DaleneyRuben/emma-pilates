import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  FounderMembershipStatus,
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { boliviaDate } from '../../time/bolivia-time';
import { decideFounderGap } from '../payments/founder-membership';
import { readFounderRules } from '../payments/prisma-founder-membership';
import type { PlanDates } from './apply-health-pause-plans';
import type { Actor } from './settle-health-pause';

type Transaction = Prisma.TransactionClient;

/**
 * A founder who lost her place because her plan ran out before anybody
 * granted the pause gets it back, when the new dates leave no gap. One who
 * bought again after losing it is left as she is.
 */
export const findFounderToRecover = async (
  transaction: Transaction,
  input: { clientId: string; planDates: PlanDates; now: Date },
): Promise<{ id: string; lostAt: Date } | null> => {
  const { clientId, planDates, now } = input;
  const lost = await transaction.founderMembership.findFirst({
    where: {
      clientId,
      deletedAt: null,
      status: FounderMembershipStatus.LOST,
      reason: 'gap',
      lostAt: { not: null },
    },
    select: { id: true, lostAt: true },
  });
  if (lost === null) return null;
  const lostAt = lost.lostAt!;
  const realSale = {
    clientId,
    kind: PaymentKind.PLAN,
    method: { not: PaymentMethod.COURTESY },
  };
  const boughtAgain = await transaction.payment.count({
    where: {
      ...realSale,
      state: { in: [PaymentState.PENDING, PaymentState.CONFIRMED] },
      OR: [{ createdAt: { gte: lostAt } }, { decidedAt: { gte: lostAt } }],
    },
  });
  if (boughtAgain > 0) return null;
  const plans = await transaction.subscription.findMany({
    where: {
      clientId,
      endedByVoid: false,
      payment: { ...realSale, state: PaymentState.CONFIRMED },
    },
    select: { id: true, endsOn: true },
  });
  const ends = plans.map((plan) =>
    (planDates.get(plan.id)?.endsOn ?? plan.endsOn).getTime(),
  );
  const decision = decideFounderGap({
    today: boliviaDate(now),
    rules: await readFounderRules(transaction),
    membership: { status: 'active', lostAt: null },
    latestRealEnd: ends.length === 0 ? null : new Date(Math.max(...ends)),
    nextStart: null,
  });
  return decision.lose ? null : { id: lost.id, lostAt };
};

export const recoverFounderPlace = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    clientId: string;
    planDates: PlanDates;
    pauseId: string;
    actor: Actor;
    now: Date;
  },
): Promise<void> => {
  const { clientId, actor, now } = input;
  const lost = await findFounderToRecover(transaction, input);
  if (lost === null) return;
  await transaction.founderMembership.update({
    where: { id: lost.id },
    data: {
      status: FounderMembershipStatus.ACTIVE,
      reason: null,
      lostAt: null,
    },
  });
  await transaction.auditRecord.create({
    data: {
      actionCode: 'founder_membership.recovered',
      outcome: AuditOutcome.SUCCEEDED,
      actorKind: AuditActorKind.ACCOUNT,
      actorAccountId: actor.audit.accountId,
      actorRole: actor.audit.role,
      impersonationId: actor.audit.impersonationId,
      targetType: 'founder_membership',
      targetId: lost.id,
      correlationId: input.pauseId,
      occurredAt: now,
      metadata: { lostAt: lost.lostAt.toISOString() },
    },
  });
  const account = await transaction.account.findFirst({
    where: { clientId, deletedAt: null },
    select: { id: true },
  });
  if (account !== null) {
    await recordNotification(transaction, {
      accountId: account.id,
      category: 'subscription_payment',
      type: 'founder_membership_recovered',
      businessEventKey: `founder-membership-recovered:${lost.id}:${input.pauseId}`,
      title: 'Membresía fundadora',
      message: 'Tu membresía fundadora sigue activa.',
      destination: { type: 'subscription', id: null },
      occurredAt: now,
    });
  }
};
