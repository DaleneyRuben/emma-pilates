import type { PrismaClient } from '../../generated/prisma/client';
import { boliviaDate } from '../../time/bolivia-time';
import {
  readLiveHealthPause,
  readOtherPauses,
  readWholePause,
} from '../health-pause/live-pauses';
import { loadQueuedRenewalStart } from '../payments/freeze-window';
import { loadDecisionEnds } from '../payments/prisma-freeze-reads';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { clientSubscriptionPauseReads } from './client-subscription-pause-reads';
import { readInactiveInvite } from './prisma-inactive-invite';
import type {
  ClientFreezeSummary,
  ClientOtherPause,
} from './client-subscription';

const civil = (date: Date) => date.toISOString().slice(0, 10);

const readLatestFreeze = async (
  prisma: PrismaClient,
  subscriptionId: string,
): Promise<ClientFreezeSummary | null> => {
  const row = await prisma.freeze.findFirst({
    where: { subscriptionId, deletedAt: null },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      state: true,
      startsOn: true,
      endsOn: true,
      auditRecordId: true,
    },
  });
  if (row === null) return null;
  const recorded =
    row.state === 'APPROVED'
      ? (await loadDecisionEnds(prisma, [row])).get(row.auditRecordId ?? '')
      : undefined;
  return {
    id: row.id,
    state: row.state.toLowerCase() as ClientFreezeSummary['state'],
    startsOn: civil(row.startsOn),
    endsOn: civil(row.endsOn),
    ...(recorded?.nextPlanStartsOn === undefined
      ? {}
      : {
          nextPlanStartsOn: recorded.nextPlanStartsOn,
          nextPlanStartsOnAfter: recorded.nextPlanStartsOnAfter,
        }),
  };
};

/**
 * Mi plan's Freeze facts (walkthrough finding 51): the latest Freeze of the
 * plan (after a refusal or a withdrawal she may ask again), the plan's
 * length, and the start of a next plan already queued, which caps the days.
 */
export const clientSubscriptionFreezeReads = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
) => ({
  // Follow-up 331: the hold an Observation puts on the Plan, and a void.
  ...clientSubscriptionPauseReads(prisma),
  // Kept here so booking.module.ts, past the size limit, does not grow: a
  // friend whose code gave no pass (walkthrough n.º 22, C02j).
  readInactiveInvite: (clientId: string) =>
    readInactiveInvite(prisma, clientId, new Date()),
  readQueuedPlanStart: (clientId: string, after: Date) =>
    loadQueuedRenewalStart(prisma, { clientId, after }).then((queued) =>
      queued === null ? null : { ...queued, startsOn: civil(queued.startsOn) },
    ),
  readClosedDays: () => readClosedDays(prisma),
  readFreeze: async (
    subscriptionId: string,
  ): Promise<ClientFreezeSummary | null> => {
    const whole = async (
      pause: ClientFreezeSummary,
    ): Promise<ClientFreezeSummary> => {
      if (pause.state !== 'approved') return pause;
      const { clientId } = await prisma.subscription.findUniqueOrThrow({
        where: { id: subscriptionId },
        select: { clientId: true },
      });
      const dates = await readWholePause(
        prisma,
        clientId,
        new Date(pause.startsOn),
      );
      return dates === null ? pause : { ...pause, endsOn: civil(dates.endsOn) };
    };
    const today = boliviaDate(now());
    const [paused, freeze] = await Promise.all([
      readLiveHealthPause(prisma, { subscriptionId, today }),
      readLatestFreeze(prisma, subscriptionId),
    ]);
    // Booking ADR-0017: a health pause reads as an approved Freeze, so the
    // installed 1.6.0 blocks its days, and neither she nor reception learns
    // it is for her health. A normal one that comes before it shows first.
    if (
      paused === null ||
      (freeze?.state === 'approved' &&
        freeze.endsOn >= civil(today) &&
        freeze.startsOn < civil(paused.startsOn))
    ) {
      return freeze && whole(freeze);
    }
    return whole({
      id: paused.id,
      state: 'approved',
      startsOn: civil(paused.startsOn),
      endsOn: civil(paused.endsOn),
    });
  },
  // `freeze` holds one pause, and she can have more (booking ADR-0017): the
  // days of the others, in any plan of hers, are refused as well.
  readOtherPauses: async (
    clientId: string,
    shown: ClientFreezeSummary | null,
  ): Promise<ClientOtherPause[]> => {
    const others = await readOtherPauses(prisma, {
      clientId,
      today: boliviaDate(now()),
      shownDay: shown?.state === 'approved' ? new Date(shown.startsOn) : null,
    });
    return others.map(({ startsOn, endsOn }) => ({
      startsOn: civil(startsOn),
      endsOn: civil(endsOn),
    }));
  },
  readPlanDurationDays: (subscriptionId: string) =>
    prisma.subscription
      .findUnique({
        where: { id: subscriptionId },
        select: { durationDaysSnapshot: true },
      })
      .then((row) => row?.durationDaysSnapshot ?? null),
});
