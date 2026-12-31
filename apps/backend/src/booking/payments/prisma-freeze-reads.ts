import type { PrismaClient } from '../../generated/prisma/client';
import { FreezeState } from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import { requireOperations } from '../administration/administration-errors';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';
import {
  listHealthPauseReviews,
  readHealthPauseReview,
} from '../health-pause/health-pause-freeze-list';
import { noClosedDays, type ClosedDays } from '../studio-closures/closed-days';
import { readClosedDays } from '../studio-closures/read-closed-days';
import { endWithFreeze } from './freeze';
import { isPlanHeld } from './freeze-window';
import { readFreezeEffects, type FreezeEffects } from './freeze-moves';
import { PaymentRuleError } from './payment-errors';

const reviewSelect = {
  id: true,
  startsOn: true,
  endsOn: true,
  reason: true,
  state: true,
  refusalReason: true,
  auditRecordId: true,
  decidedAt: true,
  decidedByAccount: { select: { staffMember: { select: { name: true } } } },
  client: clientNameSelect,
  subscription: {
    select: {
      id: true,
      planNameSnapshot: true,
      endsOn: true,
      remainingClassAllowance: true,
    },
  },
} as const;

const civil = (date: Date) => date.toISOString().slice(0, 10);

const addCivil = (date: Date, days: number) =>
  new Date(date.getTime() + days * 86_400_000);

const frozenDays = (startsOn: Date, endsOn: Date) =>
  Math.round((endsOn.getTime() - startsOn.getTime()) / 86_400_000) + 1;

type DecisionEnds = {
  planEndsOn?: string;
  planEndsOnAfter?: string;
  paymentHeld?: boolean;
} & FreezeEffects;

const isCivilText = (value: unknown): value is string =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);

// The ends written into the decision's audit record (approve, refuse,
// withdraw). Older decisions have none and fall back to the derivation.
export const loadDecisionEnds = async (
  prisma: PrismaClient,
  rows: readonly { state: FreezeState; auditRecordId: string | null }[],
): Promise<Map<string, DecisionEnds>> => {
  const ids = rows
    .filter((row) => row.state !== FreezeState.REQUESTED)
    .map((row) => row.auditRecordId)
    .filter((id): id is string => id !== null);
  if (ids.length === 0) return new Map();
  const records = await prisma.auditRecord.findMany({
    where: { id: { in: ids } },
    select: { id: true, metadata: true },
  });
  return new Map(
    records.map((record) => {
      const metadata = (record.metadata ?? {}) as Record<string, unknown>;
      return [
        record.id,
        {
          ...(isCivilText(metadata.planEndsOn)
            ? { planEndsOn: metadata.planEndsOn }
            : {}),
          ...(isCivilText(metadata.planEndsOnAfter)
            ? { planEndsOnAfter: metadata.planEndsOnAfter }
            : {}),
          ...(isCivilText(metadata.nextPlanStartsOn) &&
          isCivilText(metadata.nextPlanStartsOnAfter)
            ? {
                nextPlanStartsOn: metadata.nextPlanStartsOn,
                nextPlanStartsOnAfter: metadata.nextPlanStartsOnAfter,
              }
            : {}),
        },
      ];
    }),
  );
};

/** What the review of a request to decide says beside its own dates. */
const readRequestFacts = async (
  prisma: PrismaClient,
  row: { id: string; subscription: { id: string } },
  now: Date,
) => ({
  ...(await readFreezeEffects(prisma, row.id, now)),
  paymentHeld: await isPlanHeld(prisma, row.subscription.id),
});

const toReview = (
  row: {
    id: string;
    startsOn: Date;
    endsOn: Date;
    reason: string;
    state: FreezeState;
    refusalReason: string | null;
    decidedAt: Date | null;
    decidedByAccount: { staffMember: { name: string } | null } | null;
    auditRecordId: string | null;
    client: { name: string; profileImageAssetId: string | null };
    subscription: {
      planNameSnapshot: string;
      endsOn: Date;
      remainingClassAllowance: number;
    };
  },
  recorded: DecisionEnds = {},
  closed: ClosedDays = noClosedDays,
) => {
  // Walkthrough finding 52: the plan's end before this Freeze and the end
  // approving it produces. An approved Freeze already moved the stored end
  // by its days; a refused one never moves it.
  const days = frozenDays(row.startsOn, row.endsOn);
  const approved = row.state === FreezeState.APPROVED;
  const before = approved
    ? addCivil(row.subscription.endsOn, -days)
    : row.subscription.endsOn;
  const after =
    row.state === FreezeState.REFUSED || row.state === FreezeState.WITHDRAWN
      ? null
      : approved
        ? addCivil(before, days)
        : endWithFreeze(before, row, closed);
  // The Client withdraws her own request; a health pause or a voided sale
  // takes one off by the staff member who did that.
  const decidedByName =
    row.decidedByAccount?.staffMember?.name ??
    (row.state === FreezeState.WITHDRAWN ? row.client.name : null);
  return {
    id: row.id,
    kind: 'freeze' as const,
    ...clientNameAndPhoto(row.client),
    planName: row.subscription.planNameSnapshot,
    // FIX-091 (W16 B): what her Plan has left, as the review panel says.
    remainingClassAllowance: row.subscription.remainingClassAllowance,
    startsOn: civil(row.startsOn),
    endsOn: civil(row.endsOn),
    reason: row.reason,
    state: row.state.toLowerCase() as
      'requested' | 'approved' | 'refused' | 'withdrawn',
    planEndsOn: recorded.planEndsOn ?? civil(before),
    planEndsOnAfter:
      after === null ? null : (recorded.planEndsOnAfter ?? civil(after)),
    ...(recorded.nextPlanStartsOn === undefined
      ? {}
      : {
          nextPlanStartsOn: recorded.nextPlanStartsOn,
          nextPlanStartsOnAfter: recorded.nextPlanStartsOnAfter,
        }),
    ...(recorded.cancelledBookings === undefined
      ? {}
      : { cancelledBookings: recorded.cancelledBookings }),
    ...(recorded.paymentHeld === undefined
      ? {}
      : { paymentHeld: recorded.paymentHeld }),
    decidedAt: row.decidedAt?.toISOString() ?? null,
    decidedByName,
    refusalReason: row.refusalReason,
  };
};

// The latest decisions first, so Pausas can show what was decided.
const decidedListLimit = 50;

export const createFreezeReads = (
  prisma: PrismaClient,
  now: () => Date = () => new Date(),
) => ({
  listRequestedFreezes: async (principal: AuthenticatedPrincipal) => {
    requireOperations(principal);
    const rows = await prisma.freeze.findMany({
      where: { state: FreezeState.REQUESTED, deletedAt: null },
      orderBy: { createdAt: 'asc' },
      select: reviewSelect,
    });
    const closed = await readClosedDays(prisma);
    // One at a time: each reads all her plans, and the list is short.
    const reviews: ReturnType<typeof toReview>[] = [];
    for (const row of rows) {
      reviews.push(
        toReview(row, await readRequestFacts(prisma, row, now()), closed),
      );
    }
    return reviews;
  },
  listDecidedFreezes: async (principal: AuthenticatedPrincipal) => {
    requireOperations(principal);
    const rows = await prisma.freeze.findMany({
      where: {
        state: {
          in: [
            FreezeState.APPROVED,
            FreezeState.REFUSED,
            FreezeState.WITHDRAWN,
          ],
        },
        deletedAt: null,
      },
      orderBy: [{ decidedAt: 'desc' }, { createdAt: 'desc' }],
      take: decidedListLimit,
      select: reviewSelect,
    });
    const ends = await loadDecisionEnds(prisma, rows);
    // Booking ADR-0017: the pauses for health, in the same list.
    const forHealth = await listHealthPauseReviews(prisma, {
      limit: decidedListLimit,
      today: boliviaDate(now()),
    });
    const instant = (review: { decidedAt: string | null }) =>
      review.decidedAt ?? '';
    return [
      ...rows.map((row) =>
        toReview(row, ends.get(row.auditRecordId ?? '') ?? {}),
      ),
      ...forHealth,
    ]
      .sort((one, other) => instant(other).localeCompare(instant(one)))
      .slice(0, decidedListLimit);
  },
  readFreezeReview: async (
    command: { freezeId: string },
    principal: AuthenticatedPrincipal,
  ) => {
    requireOperations(principal);
    const row = await prisma.freeze.findFirst({
      where: { id: command.freezeId, deletedAt: null },
      select: reviewSelect,
    });
    if (row === null) {
      const forHealth = await readHealthPauseReview(prisma, {
        id: command.freezeId,
        today: boliviaDate(now()),
      });
      if (forHealth !== null) return forHealth;
      throw new PaymentRuleError(
        'freeze_not_allowed',
        'Este plan no se puede pausar.',
      );
    }
    if (row.state === FreezeState.REQUESTED) {
      return toReview(
        row,
        await readRequestFacts(prisma, row, now()),
        await readClosedDays(prisma),
      );
    }
    const ends = await loadDecisionEnds(prisma, [row]);
    return toReview(row, ends.get(row.auditRecordId ?? '') ?? {});
  },
});
