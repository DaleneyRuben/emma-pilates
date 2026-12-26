import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  PaymentKind,
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
  SubscriptionState,
} from '../../generated/prisma/client';
import { runIdempotent } from '../../database/run-idempotent';
import {
  recordNotification as defaultNotificationRecorder,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { addCivilDays, boliviaDate } from '../../time/bolivia-time';
import { grantFounderPlace } from './prisma-founder-membership';
import {
  AdministrationError,
  requireAdministrator,
} from '../administration/administration-errors';
import { deprecatedDurationMonths } from '../catalog/plan-validity';
import {
  assertCourtesyTerm,
  courtesyAccessPlan,
  evaluateCourtesyGrant,
  legacyCourtesyPlanName,
} from './courtesy-access';
import { PaymentRuleError } from './payment-errors';
import type { PaymentView } from './prisma-payment-commands';
import { grantGiftClass } from './allowance-adjustments';
import {
  allocateStartDate,
  endSubscriptionEarly,
  loadPlanBlockingCourtesy,
  readStartDateRules,
  type StartDateRules,
} from './prisma-start-date-allocation';
import {
  expireSubscription,
  loadActiveSubscription,
  notifyPaymentConfirmed,
  retireVoidedSubscriptions,
} from './subscription-allocation';
import { collectOwedCampaignClasses } from './owed-campaign-classes';

type Transaction = Prisma.TransactionClient;

export type CourtesyAccessDependencies = {
  now: () => Date;
  recordNotification?: NotificationRecorder;
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

// The hidden «Plan de cortesía» is made on the first grant rather than
// seeded, so it survives the production reset (ADR-0104) without a step. One
// still called «Acceso de prueba» is renamed on its next grant, so no
// migration is needed; past Payments keep their name snapshot.
// BKM-005 stores its catalog validity in days; the chosen end date still
// decides the Subscription.
const findOrCreateCourtesyPlan = async (
  transaction: Transaction,
  now: Date,
) => {
  const select = {
    id: true,
    name: true,
    durationDays: true,
    classAllowance: true,
  } as const;
  const existing = await transaction.plan.findFirst({
    where: {
      name: { in: [courtesyAccessPlan.name, legacyCourtesyPlanName] },
      priceCentavos: 0,
      hiddenAt: { not: null },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    select,
  });
  if (existing?.name === legacyCourtesyPlanName) {
    return transaction.plan.update({
      where: { id: existing.id },
      data: { name: courtesyAccessPlan.name },
      select,
    });
  }
  if (existing !== null) return existing;
  return transaction.plan.create({
    data: { ...courtesyAccessPlan, displayOrder: 0, hiddenAt: now },
    select,
  });
};

// REL-011: only an Administrator grants Courtesy Access. It creates a
// confirmed Bs 0 courtesy Payment and a Subscription of 16 classes from today
// to the chosen date, audits it, and sends the usual «Pago confirmado» push.
// It never qualifies a Referral, because it is not a first real Subscription.
// Free access is not a sale, so the Opening Date holds back no start before
// it: the testers' access runs while the studio is still closed.
const courtesyStartRules = async (
  transaction: Transaction,
  startsOn: Date | undefined,
): Promise<StartDateRules> => {
  const rules = await readStartDateRules(transaction);
  const beforeOpening =
    rules.openingDate !== null &&
    (startsOn === undefined ||
      startsOn.getTime() < rules.openingDate.getTime());
  return beforeOpening ? { ...rules, openingDate: null } : rules;
};

export const createPrismaCourtesyAccess = (
  prisma: PrismaClient,
  dependencies: CourtesyAccessDependencies,
) => {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;

  const grantInTransaction = async (
    transaction: Transaction,
    command: { clientId: string; startsOn?: Date; endsOn: Date },
    principal: AuthenticatedPrincipal,
  ): Promise<{ paymentId: string }> => {
    const now = dependencies.now();
    // The row lock serializes grants and sales for the same Client.
    const locked = await transaction.$queryRaw<{ id: string }[]>`
      SELECT "id" FROM "booking"."clients"
       WHERE "id" = ${command.clientId}::uuid AND "deleted_at" IS NULL
       FOR UPDATE`;
    const account = await transaction.account.findFirst({
      where: { clientId: command.clientId, deletedAt: null },
      select: { id: true },
    });
    if (locked.length === 0 || account === null) {
      throw new AdministrationError('client_not_found');
    }

    const [active, openIntent, pendingPayment] = await Promise.all([
      loadActiveSubscription(transaction, command.clientId, now),
      transaction.purchaseIntent.findFirst({
        where: {
          clientId: command.clientId,
          state: PurchaseIntentState.OPEN,
          expiresAt: { gt: now },
        },
        select: { id: true },
      }),
      transaction.payment.findFirst({
        where: {
          clientId: command.clientId,
          state: PaymentState.PENDING,
          kind: PaymentKind.PLAN,
        },
        select: { id: true },
      }),
    ]);
    const today = boliviaDate(now);
    // FIX-019 (4), owner 2026-10-30: Courtesy Access replaces a Guest Pass
    // with no class booked; one with its class booked still blocks it.
    const replacedGuestPassId =
      active !== null && active.futureBookedCount === 0
        ? ((
            await transaction.guestPass.findFirst({
              where: { courtesySubscriptionId: active.id, deletedAt: null },
              select: { courtesySubscriptionId: true },
            })
          )?.courtesySubscriptionId ?? null)
        : null;
    const current = replacedGuestPassId === null ? active : null;
    const futureSubscriptionId = await loadPlanBlockingCourtesy(transaction, {
      clientId: command.clientId,
      today,
      startsOn: command.startsOn ?? today,
      endsOn: command.endsOn,
      running: current !== null,
    });
    const eligibility = evaluateCourtesyGrant({
      today,
      endsOn: command.endsOn,
      activeSubscription: current,
      futureSubscriptionId,
      openPurchaseIntentId: openIntent?.id ?? null,
      pendingPaymentId: pendingPayment?.id ?? null,
    });
    const allocated = allocateStartDate({
      today,
      requested: command.startsOn ?? today,
      rules: await courtesyStartRules(transaction, command.startsOn),
      active: current,
      futureSubscriptionId,
    });
    assertCourtesyTerm(allocated.startsOn, command.endsOn);
    if (eligibility.subscriptionIdToExpire !== null) {
      await expireSubscription(
        transaction,
        eligibility.subscriptionIdToExpire,
        now,
      );
    }

    const plan = await findOrCreateCourtesyPlan(transaction, now);
    const payment = await transaction.payment.create({
      data: {
        clientId: command.clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        weeklyClassCapSnapshot: null,
        classAllowanceSnapshot: plan.classAllowance,
        planPriceCentavos: 0,
        creditAppliedCentavos: 0,
        discountCentavos: 0,
        amountDueCentavos: 0,
        startsOn: allocated.startsOn,
        method: PaymentMethod.COURTESY,
        state: PaymentState.CONFIRMED,
        submittedByAccountId: principal.accountId,
        submittedAt: now,
        decidedByAccountId: principal.accountId,
        decidedAt: now,
        createdAt: now,
      },
      select: { id: true },
    });
    // Before the new Subscription, which may overlap neither the pass nor a
    // Plan with no classes left.
    if (replacedGuestPassId !== null) {
      await endSubscriptionEarly(transaction, {
        subscriptionId: replacedGuestPassId,
        endsOn: addCivilDays(allocated.startsOn, -1),
        startsOn: allocated.startsOn,
        principal,
        now,
        paymentId: payment.id,
      });
    }
    if (
      allocated.subscriptionIdToEndEarly !== null &&
      allocated.endsOn !== undefined
    ) {
      await endSubscriptionEarly(transaction, {
        subscriptionId: allocated.subscriptionIdToEndEarly,
        endsOn: allocated.endsOn,
        startsOn: allocated.startsOn,
        principal,
        now,
        paymentId: payment.id,
      });
    }
    await retireVoidedSubscriptions(transaction, command.clientId, now);
    const subscription = await transaction.subscription.create({
      data: {
        clientId: command.clientId,
        planId: plan.id,
        paymentId: payment.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        weeklyClassCapSnapshot: null,
        originalClassAllowance: plan.classAllowance,
        remainingClassAllowance: plan.classAllowance,
        startsOn: allocated.startsOn,
        endsOn: command.endsOn,
        state: SubscriptionState.ACTIVE,
        activatedAt: now,
      },
      select: { id: true },
    });
    await grantFounderPlace(transaction, {
      clientId: command.clientId,
      paymentId: payment.id,
      now,
      courtesy: true,
    });
    // FIX-064: a campaign reaches her whatever her Plan (booking ADR-0014).
    await collectOwedCampaignClasses(transaction, {
      clientId: command.clientId,
      subscriptionId: subscription.id,
      author: {
        accountId: principal.accountId,
        role: auditActorOf(principal).role,
      },
      now,
      correlationId: payment.id,
    });
    // Courtesy Access is never a first Plan, so the gift decision declines it.
    await grantGiftClass(transaction, {
      clientId: command.clientId,
      subscriptionId: subscription.id,
      paymentId: payment.id,
      method: 'courtesy',
      hidden: true,
      priceCentavos: 0,
      founder: false,
      classAllowance: plan.classAllowance,
      earlierPlan: false,
      authorAccountId: principal.accountId,
      authorRole: auditActorOf(principal).role,
      now,
    });

    const actor = auditActorOf(principal);
    await transaction.auditRecord.create({
      data: {
        actionCode: 'payment.courtesy_granted',
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: actor.accountId,
        actorRole: actor.role,
        impersonationId: actor.impersonationId,
        targetType: 'payment',
        targetId: payment.id,
        correlationId: payment.id,
        occurredAt: now,
        metadata: {
          method: 'courtesy',
          clientId: command.clientId,
          planId: plan.id,
          classAllowance: plan.classAllowance,
          durationDays: plan.durationDays,
          startsOn: civil(allocated.startsOn),
          endsOn: civil(command.endsOn),
        },
      },
    });
    await notifyPaymentConfirmed(recordNotification, transaction, {
      clientId: command.clientId,
      paymentId: payment.id,
      subscriptionId: subscription.id,
      now,
    });
    return { paymentId: payment.id };
  };

  const readView = async (paymentId: string): Promise<PaymentView> => {
    const row = await prisma.payment.findUniqueOrThrow({
      where: { id: paymentId },
      select: {
        id: true,
        planId: true,
        planNameSnapshot: true,
        durationDaysSnapshot: true,
        classAllowanceSnapshot: true,
        planPriceCentavos: true,
        discountCentavos: true,
        discountReason: true,
        creditAppliedCentavos: true,
        amountDueCentavos: true,
        startsOn: true,
        submittedAt: true,
        decidedAt: true,
        subscription: { select: { id: true } },
      },
    });
    return {
      id: row.id,
      purchaseIntentId: null,
      method: 'courtesy',
      state: 'confirmed',
      planId: row.planId,
      planName: row.planNameSnapshot,
      durationDays: row.durationDaysSnapshot,
      durationMonths: deprecatedDurationMonths(row.durationDaysSnapshot),
      classAllowance: row.classAllowanceSnapshot,
      planPriceCentavos: row.planPriceCentavos,
      discountCentavos: row.discountCentavos,
      discountReason: row.discountReason === 'founder' ? 'founder' : null,
      creditAppliedCentavos: row.creditAppliedCentavos,
      amountDueCentavos: row.amountDueCentavos,
      startsOn: row.startsOn.toISOString().slice(0, 10),
      submittedAt: row.submittedAt,
      decidedAt: row.decidedAt,
      rejectionReason: null,
      subscriptionId: row.subscription?.id ?? null,
      // A courtesy grant is never invoiced.
      invoiceData: null,
    };
  };

  return {
    grant: async (
      command: { clientId: string; startsOn?: Date; endsOn: Date },
      principal: AuthenticatedPrincipal,
      idempotencyKey: string,
    ): Promise<PaymentView> => {
      requireAdministrator(principal);
      const stored = await runIdempotent(
        prisma,
        {
          accountId: principal.accountId,
          command: 'grant_courtesy_access',
          idempotencyKey,
          request: {
            clientId: command.clientId,
            endsOn: civil(command.endsOn),
          },
          now: dependencies.now,
          onKeyReused: () =>
            new PaymentRuleError(
              'idempotency_key_reused',
              'Idempotency Key was reused with a different request',
            ),
        },
        (transaction) => grantInTransaction(transaction, command, principal),
      );
      return readView(stored.paymentId);
    },
  };
};

export type CourtesyAccess = ReturnType<typeof createPrismaCourtesyAccess>;
