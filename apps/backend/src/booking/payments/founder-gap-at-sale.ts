import type { Prisma } from '../../generated/prisma/client';
import { PaymentMethod } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import { decideFounderGap, type FounderRules } from './founder-membership';

type Reader = Pick<
  Prisma.TransactionClient,
  'auditRecord' | 'healthPauseChange' | 'subscription'
>;

/** A next plan already paid, with the start it had before any pause. */
export type NextPlanSale = { startsOn: Date; soldAt: Date };

const dayMilliseconds = 24 * 60 * 60 * 1_000;

const frozenDaysOf = (metadata: Prisma.JsonValue): number => {
  const days = (metadata as { frozenDays?: unknown } | null)?.frozenDays;
  return typeof days === 'number' ? days : 0;
};

/**
 * Whether only the studio's pauses made the gap (owner 2026-12-22): on the
 * day she bought the next plan it was inside the limit, and since then a
 * health pause or a Freeze moved the end of the plan before it. Each decision
 * keeps the end before and after, so the end of that day is worked back.
 */
export const pausesMadeTheGap = async (
  reader: Reader,
  input: {
    clientId: string;
    rules: FounderRules;
    /** The end the gap is counted from today. */
    realEnd: Date;
    sale: NextPlanSale;
  },
): Promise<boolean> => {
  const { clientId, rules, realEnd, sale } = input;
  const plans = await reader.subscription.findMany({
    where: {
      clientId,
      endedByVoid: false,
      endsOn: { lte: realEnd },
      payment: {
        state: { not: 'VOIDED' },
        method: { not: PaymentMethod.COURTESY },
      },
    },
    select: { id: true, freezes: { select: { id: true } } },
  });
  const [changes, approvals] = await Promise.all([
    reader.healthPauseChange.findMany({
      where: {
        healthPause: { subscriptionId: { in: plans.map((plan) => plan.id) } },
        changedAt: { gt: sale.soldAt },
      },
      select: { planEndsOnBefore: true, planEndsOnAfter: true },
    }),
    reader.auditRecord.findMany({
      where: {
        actionCode: 'freeze.approved',
        targetId: {
          in: plans.flatMap((plan) => plan.freezes.map((freeze) => freeze.id)),
        },
        occurredAt: { gt: sale.soldAt },
      },
      select: { metadata: true },
    }),
  ]);
  if (changes.length === 0) return false;
  const movedSince =
    changes.reduce(
      (total, change) =>
        total +
        (change.planEndsOnAfter.getTime() - change.planEndsOnBefore.getTime()),
      0,
    ) +
    approvals.reduce(
      (total, approval) =>
        total + frozenDaysOf(approval.metadata) * dayMilliseconds,
      0,
    );
  const soldOn = boliviaDate(sale.soldAt);
  return !decideFounderGap({
    today: soldOn,
    rules,
    membership: { status: 'active', lostAt: null },
    latestRealEnd: new Date(realEnd.getTime() - movedSince),
    nextStart: sale.startsOn,
    nextSoldOn: soldOn,
  }).lose;
};
