import type { Prisma } from '../../generated/prisma/client';
import { readOpeningDays } from '../payments/opening-date-moves';
import {
  countsInFounderGap,
  founderGapPaymentSelect,
} from '../payments/founder-plan-history';
import {
  AuditActorKind,
  AuditOutcome,
  FounderMembershipStatus,
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { decideFounderGap } from '../payments/founder-membership';
import { readFounderRules } from '../payments/prisma-founder-membership';
import type { PlanDates } from './apply-health-pause-plans';
import { saleStartForGap } from './load-health-pause';
import { discountRecoveredNotice } from '../payments/founder-notices';
import type { HealthPauseDates } from './plan-health-pause';
import type { Actor } from './settle-health-pause';
import { civilDaysBetween } from './stored-health-pause';

type Transaction = Prisma.TransactionClient;

/** What the pause does to her plans; `facts` has them as if there were none. */
export type FounderPlans = {
  plans: readonly (HealthPauseDates & { id: string })[];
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
    select: { id: true, lostAt: true, since: true },
  });
  if (lost === null) return null;
  const lostAt = lost.lostAt!;
  const paid = await transaction.subscription.findMany({
    where: {
      clientId,
      endedByVoid: false,
      payment: {
        kind: PaymentKind.PLAN,
        method: { not: PaymentMethod.COURTESY },
        state: PaymentState.CONFIRMED,
      },
    },
    select: {
      id: true,
      payment: {
        select: {
          ...founderGapPaymentSelect,
          id: true,
          purchaseIntentId: true,
          startsOn: true,
          decidedAt: true,
          purchaseIntent: { select: { createdAt: true } },
        },
      },
    },
  });
  const real = paid.filter(({ payment }) =>
    countsInFounderGap(payment, lost.since),
  );
  const rules = await readFounderRules(transaction);
  const after = (plan: HealthPauseDates & { id: string }): HealthPauseDates =>
    planDates.get(plan.id) ?? plan;
  const plansOf = (rows: typeof real): HealthPauseDates[] => {
    const ids = new Set(rows.map((row) => row.id));
    return input.plans.filter((plan) => ids.has(plan.id)).map(after);
  };
  const keeps = (
    day: Date,
    plans: readonly HealthPauseDates[],
    next: { startsOn: Date; soldOn: Date } | null,
  ): boolean =>
    plans.length > 0 &&
    !decideFounderGap({
      today: day,
      rules,
      membership: { status: 'active', lostAt: null },
      latestRealEnd: latestEnd(plans.map((plan) => plan.endsOn)),
      nextStart: next?.startsOn ?? null,
      nextSoldOn: next?.soldOn ?? null,
    }).lose;
  // Judged again as the day she lost it, with the paused days in: by the
  // night's pass, or by the sale that came too late.
  const had = real.filter((row) => (row.payment?.decidedAt ?? lostAt) < lostAt);
  const lateSale = real.find(
    (row) => row.payment?.decidedAt?.getTime() === lostAt.getTime(),
  );
  // A late review moves the plan to the day it was confirmed: that is the
  // studio's delay, never her gap.
  const reviewDelay = new Map<string, number>();
  for (const { id, payment } of real) {
    if (payment === null || payment.decidedAt === null) continue;
    // Nor is a later opening: what it added in review, then to her Plan.
    const inReview = await readOpeningDays(transaction, [
      payment.id,
      payment.purchaseIntentId,
    ]);
    const soldFor = addCivilDays(
      await saleStartForGap(transaction, payment),
      inReview,
    );
    const late = civilDaysBetween(soldFor, boliviaDate(payment.decidedAt));
    reviewDelay.set(
      id,
      Math.max(0, late) + inReview + (await readOpeningDays(transaction, [id])),
    );
  }
  const asNext = (row: (typeof real)[number]) => ({
    startsOn: addCivilDays(
      plansOf([row])[0]?.startsOn ?? boliviaDate(lostAt),
      -(reviewDelay.get(row.id) ?? 0),
    ),
    soldOn: boliviaDate(
      row.payment!.purchaseIntent?.createdAt ?? row.payment!.createdAt,
    ),
  });
  const next = lateSale === undefined ? null : asNext(lateSale);
  const closesTheGap = keeps(boliviaDate(lostAt), plansOf(had), next);
  // What she bought afterwards must not have left a gap of its own.
  const soldAt = (row: (typeof real)[number]) =>
    row.payment?.decidedAt ?? lostAt;
  const noLaterGap = real
    .filter((row) => soldAt(row) > lostAt)
    .every((row) =>
      keeps(
        boliviaDate(now),
        plansOf(real.filter((other) => soldAt(other) < soldAt(row))),
        asNext(row),
      ),
    );
  const coveredSince = keeps(boliviaDate(now), plansOf(real), null);
  return closesTheGap && noLaterGap && coveredSince
    ? { id: lost.id, lostAt }
    : null;
};

export const recoverFounderPlace = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: FounderPlans & {
    clientId: string;
    /** The pause, or the voided sale, that gives it back. */
    correlationId: string;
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
      correlationId: input.correlationId,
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
      businessEventKey: `founder-membership-recovered:${lost.id}:${input.correlationId}`,
      ...discountRecoveredNotice(await readFounderRules(transaction)),
      destination: { type: 'subscription', id: null },
      occurredAt: now,
    });
  }
};
