import { countReferralsOfHost } from '../payments/listed-referrals';
import { randomUUID } from 'node:crypto';
import { Prisma, type PrismaClient } from '../../generated/prisma/client';
import { AuditActorKind, AuditOutcome } from '../../generated/prisma/enums';
import { boliviaDate } from '../../time/bolivia-time';
import { accountStatus } from '../assistant/prisma-assistant-client-repository';
import { closureScope } from '../account-closure/closure-scope';
import { createCatalogRepository } from '../catalog/prisma-catalog-repository';
import { clientPhotoOf } from '../client/client-photo-of';
import { toSubscriptionSummary } from '../client/client-subscription';
import { readPlanPauses } from '../health-pause/live-pauses';
import { phoneMatches } from '../phone-search';
import { containsPattern } from '../search-pattern';
import { readLastClassDates } from './directory-last-class';
import { readEvaluationBuyers, readLastPlans } from './directory-history';
import { directoryPlan, directoryPlanSelect } from './directory-plan';
import type {
  AdministratorClientDirectory,
  AdministratorClientRow,
} from './administrator-clients';
import {
  directoryFilterCondition,
  readPresaleTold,
} from './client-directory-filter';

const accountSelect = {
  select: {
    email: true,
    activatedAt: true,
    emailVerifiedAt: true,
    disabledAt: true,
  },
} as const;

// The same "active" as the Client's own Mi plan: an ACTIVE Subscription whose
// Bolivia date range includes today.
const activeOn = (today: Date) =>
  ({
    state: 'ACTIVE',
    startsOn: { lte: today },
    endsOn: { gte: today },
  }) satisfies Prisma.SubscriptionWhereInput;

// A paid Plan whose start is still ahead; a voided sale's is not coming.
const startingAfter = (today: Date) =>
  ({
    state: 'ACTIVE',
    endedByVoid: false,
    startsOn: { gt: today },
  }) satisfies Prisma.SubscriptionWhereInput;

// A reserved place is not hers yet and a lost one is no longer.
const liveFounderPlace = {
  is: { status: 'ACTIVE', deletedAt: null },
} satisfies Prisma.ClientWhereInput['founderMembership'];

// Clients without an Account are unreachable for the studio and stay hidden,
// as in the Assistant search.
const withAccount = {
  deletedAt: null,
  account: { isNot: null },
} satisfies Prisma.ClientWhereInput;

// STAFF-004's accent- and case-insensitive match on name and email (the name
// uses the trigram index), phone however it is written.
const searchCondition = (query: string | undefined): Prisma.Sql => {
  if (query === undefined) return Prisma.empty;
  const pattern = containsPattern(query);
  return Prisma.sql`AND (booking.search_text(c.name) LIKE booking.search_text(${pattern})
    OR booking.search_text(a.email) LIKE booking.search_text(${pattern})
    OR ${phoneMatches(Prisma.sql`c.phone`, query)})`;
};

// Follow-up 338b (RW-clientas-avisame): «Avísame» lists who asked newest first.
const presaleOrder = (filter: string | undefined): Prisma.Sql =>
  filter === 'presale'
    ? Prisma.sql`(SELECT p.requested_at FROM booking.presale_interests p
        WHERE p.client_id = c.id AND p.deleted_at IS NULL) DESC,`
    : Prisma.empty;

// WEB-004: the Administrator's studio-wide directory (AW21) and one Client's
// summary (AW22), read page by page (ADR-0061) with search as its only
// filter (ADR-0062).
export const createPrismaAdministratorClients = (
  prisma: PrismaClient,
): AdministratorClientDirectory => {
  const catalog = createCatalogRepository(prisma);

  const directory: AdministratorClientDirectory = {
    list: async ({ page, pageSize, query, filter, today, now }) => {
      const search = Prisma.sql`${searchCondition(query)} ${directoryFilterCondition(filter, today, now)}`;
      // FIX-091: «Por vencer» and «Sin reservar» say how many they hold.
      const chipCount = (chip: 'expiring' | 'unbooked' | 'presale') =>
        prisma.$queryRaw<{ total: bigint }[]>`
            SELECT count(*) AS total
            FROM booking.clients c
            JOIN system.accounts a ON a.client_id = c.id
            WHERE c.deleted_at IS NULL AND NOT a.store_review ${directoryFilterCondition(chip, today, now)}`;
      const [
        matches,
        [counted],
        studioClientCount,
        activePlanClientCount,
        founderClientCount,
        [expiring],
        [unbooked],
        [presale],
      ] = await Promise.all([
        prisma.$queryRaw<{ id: string }[]>`
            SELECT c.id
            FROM booking.clients c
            JOIN system.accounts a ON a.client_id = c.id
            WHERE c.deleted_at IS NULL AND NOT a.store_review ${search}
            ORDER BY ${presaleOrder(filter)} c.name, c.id
            LIMIT ${pageSize} OFFSET ${(page - 1) * pageSize}`,
        prisma.$queryRaw<{ total: bigint }[]>`
            SELECT count(*) AS total
            FROM booking.clients c
            JOIN system.accounts a ON a.client_id = c.id
            WHERE c.deleted_at IS NULL AND NOT a.store_review ${search}`,
        prisma.client.count({ where: withAccount }),
        prisma.client.count({
          where: {
            ...withAccount,
            OR: [
              { subscriptions: { some: activeOn(today) } },
              { subscriptions: { some: startingAfter(today) } },
            ],
          },
        }),
        prisma.client.count({
          where: { ...withAccount, founderMembership: liveFounderPlace },
        }),
        chipCount('expiring'),
        chipCount('unbooked'),
        chipCount('presale'),
      ]);
      const pageIds = matches.map(({ id }) => id);
      const [rows, lastPlans, nextPlans, lastClasses, paused, evaluated] =
        await Promise.all([
          prisma.client.findMany({
            where: { id: { in: pageIds } },
            select: {
              id: true,
              name: true,
              createdAt: true,
              profileImageAssetId: true,
              phone: true,
              promotionsRefusedAt: true,
              account: accountSelect,
              subscriptions: {
                where: activeOn(today),
                select: directoryPlanSelect,
                take: 1,
              },

              founderMembership: {
                select: { number: true, status: true, deletedAt: true },
              },
              presaleInterest: {
                select: { requestedAt: true, deletedAt: true },
              },
              acquisitions: {
                where: { deletedAt: null },
                select: {
                  referrerClient: { select: { name: true } },
                  referrerStaffMember: { select: { name: true } },
                },
                take: 1,
              },
              referralReceived: {
                select: { referrer: { select: { name: true } } },
              },
            },
          }),
          readLastPlans(prisma, pageIds),
          prisma.subscription.findMany({
            where: {
              clientId: { in: pageIds },
              ...startingAfter(today),
            },
            orderBy: [{ startsOn: 'desc' }, { id: 'desc' }],
            select: { clientId: true, ...directoryPlanSelect },
          }),
          readLastClassDates(prisma, pageIds, now),
          readPlanPauses(prisma, pageIds, today),
          readEvaluationBuyers(prisma, pageIds),
        ]);
      // The earliest later Plan wins: rows come latest first.
      const nextPlanOf = new Map(
        nextPlans.map((plan) => [plan.clientId, plan]),
      );
      const byId = new Map(
        rows.flatMap((row): [string, AdministratorClientRow][] => {
          if (row.account === null) return [];
          const plan = directoryPlan(
            row.subscriptions[0],
            nextPlanOf.get(row.id),
          );
          const lastPlan = lastPlans.get(row.id) ?? null;
          const founder = row.founderMembership;
          const acquisition = row.acquisitions[0];
          return [
            [
              row.id,
              {
                id: row.id,
                name: row.name,
                photo: clientPhotoOf(row.profileImageAssetId),
                email: row.account.email,
                phone: row.phone,
                accountStatus: accountStatus(row.account),
                planName: plan?.planName ?? null,
                subscriptionStatus:
                  plan !== null
                    ? 'active'
                    : lastPlan !== null
                      ? 'expired'
                      : 'none',
                remainingClassAllowance: plan?.remainingClassAllowance ?? null,
                originalClassAllowance: plan?.originalClassAllowance ?? null,
                extraClasses: plan?.extraClasses ?? null,
                planStartsOn: plan?.planStartsOn ?? null,
                planEndsOn: plan?.planEndsOn ?? lastPlan?.endsOn ?? null,
                lastPlanName: plan === null ? (lastPlan?.name ?? null) : null,
                hasPaidEvaluation: evaluated.has(row.id),
                founderNumber:
                  founder !== null &&
                  founder.status === 'ACTIVE' &&
                  founder.deletedAt === null
                    ? founder.number
                    : null,
                // The live attribution decides (booking ADR-0009); a Client
                // registered before it was recorded keeps her Referral.
                invitedByName:
                  acquisition?.referrerStaffMember?.name ??
                  acquisition?.referrerClient?.name ??
                  row.referralReceived?.referrer.name ??
                  null,
                clientSince: boliviaDate(row.createdAt),
                lastClassOn: lastClasses.get(row.id) ?? null,
                planPause: paused.get(row.id) ?? null,
                presaleRequestedAt:
                  row.presaleInterest === null ||
                  row.presaleInterest.deletedAt !== null
                    ? null
                    : row.presaleInterest.requestedAt,
                promotionsRefused: row.promotionsRefusedAt !== null,
              },
            ],
          ];
        }),
      );
      return {
        items: matches.flatMap(({ id }) => byId.get(id) ?? []),
        page,
        pageSize,
        totalItems: Number(counted?.total ?? 0),
        studioClientCount,
        activePlanClientCount,
        founderClientCount,
        expiringClientCount: Number(expiring?.total ?? 0),
        unbookedClientCount: Number(unbooked?.total ?? 0),
        presaleClientCount: Number(presale?.total ?? 0),
        presaleTold: await readPresaleTold(prisma),
      };
    },

    read: async (clientId) => {
      const row = await prisma.client.findFirst({
        where: { id: clientId, deletedAt: null },
        select: {
          id: true,
          name: true,
          profileImageAssetId: true,
          phone: true,
          promotionsRefusedAt: true,
          referralCode: true,
          createdAt: true,
          account: accountSelect,
        },
      });
      if (row === null || row.account === null) return null;
      return {
        id: row.id,
        name: row.name,
        photo: clientPhotoOf(row.profileImageAssetId),
        email: row.account.email,
        phone: row.phone,
        accountStatus: accountStatus(row.account),
        clientSince: boliviaDate(row.createdAt),
        referralCode: row.referralCode,
        referredClientCount: await countReferralsOfHost(prisma, row.id),
        promotionsRefused: row.promotionsRefusedAt !== null,
      };
    },

    findActiveSubscription: (clientId, onDate) =>
      catalog
        .findActiveSubscription(clientId, onDate)
        .then(toSubscriptionSummary),
    findLatestSubscription: (clientId) =>
      catalog.findLatestSubscription(clientId).then(toSubscriptionSummary),
    findFutureSubscription: (clientId, after) =>
      catalog
        .findFutureSubscription(clientId, after)
        .then(toSubscriptionSummary),
    readPlanPause: async (clientId, today) =>
      (await readPlanPauses(prisma, [clientId], today)).get(clientId) ?? null,
    readClosureOutlook: async (clientId, now) => {
      const [bookings, waitlist, evaluations, pending] = await Promise.all([
        prisma.booking.count({
          where: closureScope.futureBookings(clientId, now),
        }),
        prisma.waitlistEntry.count({
          where: closureScope.activeWaitlistEntries(clientId),
        }),
        prisma.evaluation.count({
          where: closureScope.upcomingEvaluations(clientId, now),
        }),
        prisma.payment.count({ where: closureScope.pendingPayments(clientId) }),
      ]);
      return {
        futureBookingCount: bookings,
        activeWaitlistEntryCount: waitlist,
        upcomingEvaluationCount: evaluations,
        transferPaymentPending: pending > 0,
      };
    },

    // The audit names which fields changed, never their values (ADR-0055),
    // except whether she does not want promotions.
    saveProfile: async (input) => {
      const { promotionsRefused } = input;
      const promotionsChanged =
        input.previous.promotionsRefused !== promotionsRefused;
      const changedFields = [
        ...(input.previous.name === input.name ? [] : ['name']),
        ...(input.previous.phone === input.phone ? [] : ['phone']),
        ...(promotionsChanged ? ['promotions'] : []),
      ];
      await prisma.$transaction(async (transaction) => {
        await transaction.client.update({
          where: { id: input.clientId },
          data: {
            ...(changedFields.includes('name') ? { name: input.name } : {}),
            ...(changedFields.includes('phone') ? { phone: input.phone } : {}),
            ...(promotionsChanged
              ? {
                  promotionsRefusedAt: promotionsRefused
                    ? input.occurredAt
                    : null,
                }
              : {}),
          },
        });
        await transaction.auditRecord.create({
          data: {
            actionCode: 'client.profile_corrected',
            outcome: AuditOutcome.SUCCEEDED,
            actorKind: AuditActorKind.ACCOUNT,
            actorAccountId: input.actor.accountId,
            actorRole: input.actor.role,
            impersonationId: input.actor.impersonationId,
            targetType: 'client',
            targetId: input.clientId,
            correlationId: randomUUID(),
            occurredAt: input.occurredAt,
            metadata: promotionsChanged
              ? { changedFields, promotionsRefused }
              : { changedFields },
          },
        });
      });
      const saved = await directory.read(input.clientId);
      if (saved === null) throw new Error('Client vanished after its update');
      return saved;
    },

    // FIX-065: Clientas › «Exportar CSV» hands names, emails, and phones out
    // of the system, as AW35's export did.
    recordExport: async ({ actor, clientCount, filter, occurredAt }) => {
      await prisma.auditRecord.create({
        data: {
          actionCode: 'client.exported',
          outcome: AuditOutcome.SUCCEEDED,
          actorKind: AuditActorKind.ACCOUNT,
          actorAccountId: actor.audit.accountId,
          actorRole: actor.audit.role,
          impersonationId: actor.audit.impersonationId,
          targetType: 'client',
          targetId: null,
          correlationId: randomUUID(),
          occurredAt,
          metadata:
            filter === undefined ? { clientCount } : { clientCount, filter },
        },
      });
    },
  };
  return directory;
};
