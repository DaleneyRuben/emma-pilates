import type { Prisma } from '../../generated/prisma/client';
import { openDaysIn } from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';

/**
 * A renewal bought with no classes left ends the plan before it on the eve of
 * its own start (booking ADR-0005), so the days a pause had given that plan
 * go with the cut. The cut's audit record says how many, by pause: changing
 * or taking off that pause later must not take them away a second time, from
 * the renewal.
 */
export type PausedDays = Readonly<Record<string, number>>;

// Whole, as the audit event catalog lists it.
export const { actionCode: pauseCarriedAction } = {
  actionCode: 'subscription.pause_carried',
};

/** What a cut writes in its audit record; nothing for a plan never paused. */
export const pausedDaysOf = async (
  transaction: Pick<Prisma.TransactionClient, 'healthPause' | 'studioClosure'>,
  subscriptionId: string,
): Promise<{ pausedDays?: PausedDays }> => {
  const pauses = await transaction.healthPause.findMany({
    where: { subscriptionId, deletedAt: null },
    select: { id: true, startsOn: true, endsOn: true },
  });
  if (pauses.length === 0) return {};
  const closed = await readClosedDays(transaction);
  return {
    pausedDays: Object.fromEntries(
      pauses.map((pause) => [pause.id, openDaysIn(pause, closed)]),
    ),
  };
};

export const pausedDaysIn = (metadata: unknown): PausedDays =>
  (metadata as { pausedDays?: PausedDays } | null)?.pausedDays ?? {};

type PausedPlans = {
  id: string;
  subscriptionId: string;
  freezeEffects: readonly { freeze: { subscriptionId: string } }[];
};

// The renewal did not absorb the days it took with it: all of them when the
// whole pause went, or those of the half that did.
const daysAbsorbed = async (
  transaction: Pick<Prisma.TransactionClient, 'auditRecord'>,
  pauseId: string,
  correlationId: string,
  all: number,
): Promise<number> => {
  const carried = await transaction.auditRecord.findMany({
    where: { actionCode: pauseCarriedAction, correlationId },
    select: { targetId: true, metadata: true },
  });
  if (carried.some(({ targetId }) => targetId === pauseId)) return 0;
  const half = carried
    .map(
      ({ metadata }) =>
        metadata as { splitFrom?: string; days: number; stayed?: number },
    )
    .find(({ splitFrom }) => splitFrom === pauseId);
  return half === undefined ? all : (half.stayed ?? all - half.days);
};

/**
 * The cuts that already took what this pause did: its days on the plan it is
 * on, and every plan cut since, whose Freezes it cannot give back any more.
 */
export const readCutsOfPause = async (
  transaction: Pick<Prisma.TransactionClient, 'auditRecord' | 'payment'>,
  pause: PausedPlans,
): Promise<{ absorbedDays: number; cutPlans: ReadonlySet<string> }> => {
  const cuts = await transaction.auditRecord.findMany({
    where: {
      actionCode: 'subscription.ended_early',
      targetType: 'subscription',
      targetId: {
        in: [
          pause.subscriptionId,
          ...pause.freezeEffects.map(({ freeze }) => freeze.subscriptionId),
        ],
      },
    },
    select: { targetId: true, correlationId: true, metadata: true },
  });
  let absorbedDays = 0;
  const cutPlans = new Set<string>();
  for (const { targetId, correlationId, metadata } of cuts) {
    const days = pausedDaysIn(metadata)[pause.id];
    if (days === undefined || targetId === null) continue;
    // A voided sale gave the plan its days back, the pause's with them.
    const standing = await transaction.payment.count({
      where: { id: correlationId, state: { not: 'VOIDED' } },
    });
    if (standing === 0) continue;
    cutPlans.add(targetId);
    if (targetId !== pause.subscriptionId) continue;
    absorbedDays = Math.max(
      absorbedDays,
      await daysAbsorbed(transaction, pause.id, correlationId, days),
    );
  }
  return { absorbedDays, cutPlans };
};

/** What is left of those days once the cut took its part. */
export const beyondAbsorbed = (days: number, absorbed: number): number =>
  absorbed === 0 ? days : Math.max(0, days - absorbed);
