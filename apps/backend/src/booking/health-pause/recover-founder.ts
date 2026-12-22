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
import type { Actor } from './settle-health-pause';

type Transaction = Prisma.TransactionClient;

/**
 * A founder who lost her place because her plan ran out before anybody
 * granted the pause gets it back, when the new dates leave no gap. One who
 * bought again after losing it is left as she is.
 */
export const recoverFounderPlace = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: { clientId: string; pauseId: string; actor: Actor; now: Date },
): Promise<boolean> => {
  const { clientId, actor, now } = input;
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
  if (lost === null) return false;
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
  if (boughtAgain > 0) return false;
  const latest = await transaction.subscription.aggregate({
    where: {
      clientId,
      endedByVoid: false,
      payment: { ...realSale, state: PaymentState.CONFIRMED },
    },
    _max: { endsOn: true },
  });
  const decision = decideFounderGap({
    today: boliviaDate(now),
    rules: await readFounderRules(transaction),
    membership: { status: 'active', lostAt: null },
    latestRealEnd: latest._max.endsOn,
    nextStart: null,
  });
  if (decision.lose) return false;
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
      metadata: { lostAt: lostAt.toISOString() },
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
  return true;
};
