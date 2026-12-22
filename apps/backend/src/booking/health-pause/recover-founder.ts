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

/** What the pause does to her plans; `facts` has them as if there were none. */
export type FounderPlans = {
  plans: readonly { id: string; endsOn: Date }[];
  planDates: PlanDates;
};

const latestEnd = (ends: readonly Date[]): Date | null =>
  ends.length === 0
    ? null
    : new Date(Math.max(...ends.map((end) => end.getTime())));

/**
 * A founder who lost her place because her plan ran out before anybody
 * granted the pause gets it back, when with the pause it would not have run
 * out. What she bought meanwhile stays as it was paid; the founder price is
 * hers again from the next purchase (owner 2026-12-22).
 */
export const findFounderToRecover = async (
  transaction: Transaction,
  input: FounderPlans & { clientId: string; now: Date },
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
  const real = await transaction.subscription.findMany({
    where: {
      clientId,
      endedByVoid: false,
      payment: {
        kind: PaymentKind.PLAN,
        method: { not: PaymentMethod.COURTESY },
        state: PaymentState.CONFIRMED,
      },
    },
    select: { id: true, payment: { select: { decidedAt: true } } },
  });
  const rules = await readFounderRules(transaction);
  const ranOut = (day: Date, ends: readonly Date[]): boolean =>
    decideFounderGap({
      today: day,
      rules,
      membership: { status: 'active', lostAt: null },
      latestRealEnd: latestEnd(ends),
      nextStart: null,
    }).lose;
  const all = new Set(real.map((plan) => plan.id));
  const hadThen = new Set(
    real
      .filter((plan) => (plan.payment?.decidedAt ?? lostAt) < lostAt)
      .map((plan) => plan.id),
  );
  const before = input.plans.filter((plan) => hadThen.has(plan.id));
  const endAfter = (plan: { id: string; endsOn: Date }): Date =>
    planDates.get(plan.id)?.endsOn ?? plan.endsOn;
  const lostOn = boliviaDate(lostAt);
  const closesTheGap =
    ranOut(
      lostOn,
      before.map((plan) => plan.endsOn),
    ) && !ranOut(lostOn, before.map(endAfter));
  const coveredSince = !ranOut(
    boliviaDate(now),
    input.plans.filter((plan) => all.has(plan.id)).map(endAfter),
  );
  return closesTheGap && coveredSince ? { id: lost.id, lostAt } : null;
};

export const recoverFounderPlace = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: FounderPlans & {
    clientId: string;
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
