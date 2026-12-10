import {
  EvaluationState,
  FounderMembershipStatus,
  PaymentMethod,
  PaymentState,
  ReferralState,
  type Prisma,
  type PrismaClient,
} from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';
import { readEvaluationKinds } from '../evaluations/evaluation-kinds';
import { containsPattern } from '../search-pattern';
import {
  requireAdministrator,
  requireOperations,
} from './administration-errors';

type Paging = { page: number; pageSize: number };

const offset = ({ page, pageSize }: Paging) => (page - 1) * pageSize;

// Courtesy Access never counts as income (booking ADR-0012), so the income
// report leaves courtesy Payments out.
const methodNames: Record<
  Exclude<PaymentMethod, typeof PaymentMethod.COURTESY>,
  'cash' | 'transfer' | 'credit_only'
> = {
  [PaymentMethod.CASH]: 'cash',
  [PaymentMethod.TRANSFER]: 'transfer',
  [PaymentMethod.CREDIT_ONLY]: 'credit_only',
};

// ADM-001 slices D and E: read-only oversight for AW25–AW27 and the income
// half of AW16 (expenses join from Back Office in BKO-002). The Evaluation
// agenda and the Referrals carry no amount, so the Coordinator reads them
// too (ADR-0108).
// Staff usability 2.1: «Pagada» or «Incluida», never the payment state.
const coverageOf = (paymentId: string | null): 'paid' | 'included' =>
  paymentId === null ? 'included' : 'paid';

export const createPrismaOversight = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => ({
  listEvaluations: async (
    query: Paging & {
      from?: Date;
      until?: Date;
      clientId?: string;
      nutritionistStaffMemberId?: string;
      branchId?: string;
    },
    principal: AuthenticatedPrincipal,
  ) => {
    requireOperations(principal);
    // WEB-040: a Client's file reads all her Evaluations, newest first.
    const forClient = query.clientId !== undefined;
    const where: Prisma.EvaluationWhereInput = {
      state: EvaluationState.BOOKED,
      // A released slot is no appointment (walkthrough finding 67); her
      // file still lists the Evaluation she paid for.
      ...(forClient ? { clientId: query.clientId } : { slotReleasedAt: null }),
      slot: {
        startsAt: { gte: query.from, lt: query.until },
        ...(query.branchId === undefined ? {} : { branchId: query.branchId }),
        ...(query.nutritionistStaffMemberId === undefined
          ? {}
          : { nutritionistStaffMemberId: query.nutritionistStaffMemberId }),
      },
    };
    const [rows, totalItems] = await Promise.all([
      prisma.evaluation.findMany({
        where,
        orderBy: [
          { slot: { startsAt: forClient ? 'desc' : 'asc' } },
          { id: 'asc' },
        ],
        skip: offset(query),
        take: query.pageSize,
        select: {
          id: true,
          clientId: true,
          paymentId: true,
          client: clientNameSelect,
          slot: {
            select: {
              startsAt: true,
              endsAt: true,
              branchId: true,
              branch: { select: { name: true } },
              nutritionist: { select: { id: true, name: true } },
            },
          },
        },
      }),
      prisma.evaluation.count({ where }),
    ]);
    const kindOf = await readEvaluationKinds(
      prisma,
      rows.map((row) => row.clientId),
    );
    return {
      items: rows.map((row) => ({
        evaluationId: row.id,
        ...clientNameAndPhoto(row.client),
        nutritionistStaffMemberId: row.slot.nutritionist.id,
        nutritionistName: row.slot.nutritionist.name,
        branchId: row.slot.branchId,
        branchName: row.slot.branch.name,
        startsAt: row.slot.startsAt,
        endsAt: row.slot.endsAt,
        kind: kindOf(row.clientId, row.slot.startsAt),
        coverage: coverageOf(row.paymentId),
      })),
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
    };
  },

  listReferrals: async (
    query: Paging & { query?: string },
    principal: AuthenticatedPrincipal,
  ) => {
    requireOperations(principal);
    const ids =
      query.query === undefined || query.query.trim() === ''
        ? undefined
        : (
            await prisma.$queryRaw<{ id: string }[]>`
              SELECT r.id
              FROM booking.referrals r
              JOIN booking.clients referrer ON referrer.id = r.referrer_client_id
              JOIN booking.clients referred ON referred.id = r.referred_client_id
              WHERE booking.search_text(referrer.name) LIKE booking.search_text(${containsPattern(query.query)})
                 OR booking.search_text(referred.name) LIKE booking.search_text(${containsPattern(query.query)})`
          ).map(({ id }) => id);
    const where: Prisma.ReferralWhereInput =
      ids === undefined ? {} : { id: { in: ids } };
    const [rows, totalItems, byState] = await Promise.all([
      prisma.referral.findMany({
        where,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        skip: offset(query),
        take: query.pageSize,
        select: {
          id: true,
          state: true,
          createdAt: true,
          awardedAt: true,
          referrerClientId: true,
          referredClientId: true,
          referrer: { select: { name: true } },
          referred: { select: { name: true } },
        },
      }),
      prisma.referral.count({ where }),
      // AW26's subtitle counts the whole studio, whatever the search.
      prisma.referral.groupBy({ by: ['state'], _count: { _all: true } }),
    ]);
    // "N referidas en total": every Referral of the referrer, not only
    // the ones the search kept.
    const referrerTotals = await prisma.referral.groupBy({
      by: ['referrerClientId'],
      where: {
        referrerClientId: {
          in: [...new Set(rows.map((row) => row.referrerClientId))],
        },
      },
      _count: { _all: true },
    });
    // FIX-060 (walkthrough finding 86): the friend's first confirmed Plan
    // purchase (a guest pass's courtesy is none) and her guest pass, which
    // records the host's extra class (BKM-014).
    const referredIds = rows.map((row) => row.referredClientId);
    const [purchases, passes] = await Promise.all([
      prisma.payment.groupBy({
        by: ['clientId'],
        where: {
          clientId: { in: referredIds },
          kind: 'PLAN',
          state: 'CONFIRMED',
          method: { not: 'COURTESY' },
        },
        _min: { decidedAt: true },
      }),
      prisma.guestPass.findMany({
        where: { friendClientId: { in: referredIds }, deletedAt: null },
        select: { friendClientId: true, rewardedAt: true, rewardOwed: true },
      }),
    ]);
    const inviteRewardOf = (friendClientId: string) => {
      const pass = passes.find((row) => row.friendClientId === friendClientId);
      if (pass?.rewardedAt) {
        return {
          inviteReward: 'granted' as const,
          inviteRewardGrantedAt: pass.rewardedAt,
        };
      }
      return {
        inviteReward: pass?.rewardOwed ? ('owed' as const) : ('none' as const),
        inviteRewardGrantedAt: null,
      };
    };
    const countOf = (state: ReferralState) =>
      byState.find((group) => group.state === state)?._count._all ?? 0;
    return {
      items: rows.map((row) => ({
        referralId: row.id,
        referrerName: row.referrer.name,
        referrerReferralCount:
          referrerTotals.find(
            (group) => group.referrerClientId === row.referrerClientId,
          )?._count._all ?? 0,
        referredName: row.referred.name,
        registeredAt: row.createdAt,
        awardedAt: row.awardedAt,
        state:
          row.state === 'AWARDED' ? ('awarded' as const) : ('pending' as const),
        firstPurchaseAt:
          purchases.find((group) => group.clientId === row.referredClientId)
            ?._min.decidedAt ?? null,
        ...inviteRewardOf(row.referredClientId),
      })),
      page: query.page,
      pageSize: query.pageSize,
      totalItems,
      awardedCount: countOf(ReferralState.AWARDED),
      pendingCount: countOf(ReferralState.PENDING),
    };
  },

  // The 40 places, numbered in confirmation order. Administrator only
  // (ADR-0102): the Coordinator never sees money.
  listFounders: async (principal: AuthenticatedPrincipal) => {
    requireAdministrator(principal);
    const [rows, granted, settings] = await Promise.all([
      prisma.founderMembership.findMany({
        where: {
          deletedAt: null,
          status: {
            in: [FounderMembershipStatus.ACTIVE, FounderMembershipStatus.LOST],
          },
        },
        orderBy: { number: 'asc' },
        select: {
          id: true,
          number: true,
          since: true,
          status: true,
          client: clientNameSelect,
        },
      }),
      prisma.founderMembership.count({
        where: {
          deletedAt: null,
          status: {
            in: [
              FounderMembershipStatus.ACTIVE,
              FounderMembershipStatus.RESERVED,
            ],
          },
        },
      }),
      prisma.studioSettingsVersion.findFirst({
        orderBy: { version: 'desc' },
        select: { founderPlaces: true },
      }),
    ]);
    return {
      items: rows.map((row) => ({
        membershipId: row.id,
        number: row.number,
        ...clientNameAndPhoto(row.client),
        since: row.since,
        status:
          row.status === FounderMembershipStatus.LOST
            ? ('lost' as const)
            : ('active' as const),
      })),
      granted,
      places: settings?.founderPlaces ?? 40,
    };
  },

  // CONTEXT-MAP: cash income belongs to its collection Branch; transfer and
  // Credit-only Payments appear only in the all-Branches result.
  incomeReport: async (
    query: { from: Date; until: Date; branchId?: string },
    principal: AuthenticatedPrincipal,
  ) => {
    requireAdministrator(principal);
    const branch =
      query.branchId === undefined
        ? {}
        : {
            method: PaymentMethod.CASH,
            collectedAtBranchId: query.branchId,
          };
    const [payments, voided] = await Promise.all([
      prisma.payment.findMany({
        where: {
          state: PaymentState.CONFIRMED,
          decidedAt: { gte: query.from, lt: query.until },
          ...branch,
        },
        select: {
          id: true,
          method: true,
          kind: true,
          planPriceCentavos: true,
          discountCentavos: true,
          discountReason: true,
          amountDueCentavos: true,
          decidedAt: true,
        },
      }),
      // A voided sale leaves the totals and stays visible with its reason.
      prisma.payment.findMany({
        where: {
          state: PaymentState.VOIDED,
          voidedAt: { gte: query.from, lt: query.until },
          ...branch,
        },
        select: {
          id: true,
          clientId: true,
          voidReason: true,
          amountDueCentavos: true,
          voidedAt: true,
        },
        orderBy: [{ voidedAt: 'asc' }, { id: 'asc' }],
      }),
    ]);
    const byMethod = { cash: 0, transfer: 0, credit_only: 0 };
    const byKind = { plan: 0, evaluation: 0 };
    const months = new Map<string, number>();
    let listPriceCentavos = 0;
    let discountCentavos = 0;
    const sales: {
      paymentId: string;
      planPriceCentavos: number;
      discountCentavos: number;
      discountReason: string | null;
      amountDueCentavos: number;
    }[] = [];
    for (const payment of payments) {
      if (payment.method === PaymentMethod.COURTESY) continue;
      byMethod[methodNames[payment.method]] += payment.amountDueCentavos;
      byKind[payment.kind === 'EVALUATION' ? 'evaluation' : 'plan'] +=
        payment.amountDueCentavos;
      listPriceCentavos += payment.planPriceCentavos;
      discountCentavos += payment.discountCentavos;
      const month = `${boliviaDate(payment.decidedAt!).toISOString().slice(0, 7)}-01`;
      months.set(month, (months.get(month) ?? 0) + payment.amountDueCentavos);
      if (payment.discountCentavos > 0) {
        sales.push({
          paymentId: payment.id,
          planPriceCentavos: payment.planPriceCentavos,
          discountCentavos: payment.discountCentavos,
          discountReason: payment.discountReason,
          amountDueCentavos: payment.amountDueCentavos,
        });
      }
    }
    return {
      from: query.from,
      until: query.until,
      branchId: query.branchId ?? null,
      totalCentavos: byMethod.cash + byMethod.transfer + byMethod.credit_only,
      listPriceCentavos,
      discountCentavos,
      byMethod,
      byKind,
      months: [...months.entries()]
        .sort(([left], [right]) => left.localeCompare(right))
        .map(([month, totalCentavos]) => ({ month, totalCentavos })),
      sales,
      generatedAt: dependencies.now(),
      voided: voided.map((payment) => ({
        paymentId: payment.id,
        clientId: payment.clientId,
        voidReason: payment.voidReason ?? '',
        amountDueCentavos: payment.amountDueCentavos,
        voidedAt: payment.voidedAt!,
      })),
    };
  },
});

export type Oversight = ReturnType<typeof createPrismaOversight>;

export type VoidedIncomeRow = {
  paymentId: string;
  clientId: string;
  voidReason: string;
  amountDueCentavos: number;
  voidedAt: Date;
};
