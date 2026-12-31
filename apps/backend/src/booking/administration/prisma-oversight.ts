import {
  FounderMembershipStatus,
  PaymentMethod,
  PaymentState,
  type PrismaClient,
} from '../../generated/prisma/client';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { boliviaDate } from '../../time/bolivia-time';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';
import { lapsedHold } from '../payments/founder-reservation';
import {
  listAdminEvaluations,
  type AdminEvaluationQuery,
} from './prisma-admin-evaluations';
import {
  requireAdministrator,
  requireOperations,
} from './administration-errors';
import { standingPlanWhere } from '../payments/gift-class-history';
import { readWonRewards } from '../payments/won-reward';
import { readReferralPage } from './referral-page';

type Paging = { page: number; pageSize: number };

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
export const createPrismaOversight = (
  prisma: PrismaClient,
  dependencies: { now: () => Date },
) => ({
  listEvaluations: async (
    query: AdminEvaluationQuery,
    principal: AuthenticatedPrincipal,
  ) => {
    requireOperations(principal);
    return listAdminEvaluations(prisma, query, dependencies.now());
  },

  listReferrals: async (
    query: Paging & { query?: string },
    principal: AuthenticatedPrincipal,
  ) => {
    requireOperations(principal);
    const { rows, ...counts } = await readReferralPage(prisma, query);
    // FIX-060 (walkthrough finding 86): the friend's first confirmed Plan
    // purchase (a guest pass's courtesy is none) and her guest pass, which
    // records the host's extra class (BKM-014). Without a pass it is found by
    // the sale that won it (booking ADR-0021).
    const referredIds = rows.map((row) => row.referredClientId);
    const [purchases, passes, won] = await Promise.all([
      prisma.payment.groupBy({
        by: ['clientId'],
        where: {
          clientId: { in: referredIds },
          ...standingPlanWhere,
        },
        _min: { decidedAt: true },
      }),
      prisma.guestPass.findMany({
        where: { friendClientId: { in: referredIds }, deletedAt: null },
        select: {
          hostClientId: true,
          friendClientId: true,
          rewardedAt: true,
          rewardOwed: true,
        },
      }),
      readWonRewards(prisma, referredIds),
    ]);
    const inviteRewardOf = ({
      referredClientId,
      referrerClientId,
    }: (typeof rows)[number]) => {
      const pass = passes.find(
        ({ friendClientId, hostClientId }) =>
          friendClientId === referredClientId &&
          hostClientId === referrerClientId,
      );
      const reward = won.get(referredClientId);
      // The desk may have moved her code: the class is of another host then.
      const hers = reward?.hostClientId === referrerClientId;
      const grantedAt =
        pass === undefined ? (hers ? reward.grantedAt : null) : pass.rewardedAt;
      if (grantedAt) {
        return {
          inviteReward: 'granted' as const,
          inviteRewardGrantedAt: grantedAt,
        };
      }
      return {
        inviteReward:
          (pass?.rewardOwed ?? hers) ? ('owed' as const) : ('none' as const),
        inviteRewardGrantedAt: null,
      };
    };
    return {
      items: rows.map((row) => ({
        referralId: row.id,
        referrerName: row.referrerName,
        referrerReferralCount: row.referrerReferralCount,
        referredName: row.referredName,
        registeredAt: row.createdAt,
        awardedAt: row.awardedAt,
        state: row.state,
        firstPurchaseAt:
          purchases.find((group) => group.clientId === row.referredClientId)
            ?._min.decidedAt ?? null,
        ...inviteRewardOf(row),
      })),
      page: query.page,
      pageSize: query.pageSize,
      ...counts,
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
          NOT: lapsedHold(dependencies.now()),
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
