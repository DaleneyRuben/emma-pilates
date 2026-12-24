import type { Prisma } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  CreditLedgerActorKind,
  ImageAssetPurpose,
  ImageAssetState,
  PaymentKind,
  PaymentMethod,
  PaymentState,
  PrismaClient,
  PurchaseIntentState,
  ReferralState,
  SubscriptionState,
} from '../../generated/prisma/client';
import {
  recordNotification as defaultNotificationRecorder,
  settleReviewNotices,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';
import { withClosedDays } from '../studio-closures/plan-with-closed-days';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../commands/create-booking';
import { decideEvaluationTransfer } from '../evaluations/evaluation-payment-decision';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';
import { evaluationReceiptOf } from '../evaluations/evaluation-payment-receipt';
import { createFreezeCommands } from './prisma-freeze';
import { createFreezeReads } from './prisma-freeze-reads';
import { moveReturnedClasses } from './move-returned-classes';
import {
  allocateStartDate,
  endSubscriptionEarly,
  recordStartDateMoved,
  startsOnAtConfirmation,
  parseRequestedStartDate,
  subscriptionTermFor,
  todayOf,
} from './prisma-start-date-allocation';
import type { CreditSummary } from './credit-summary';
import { activeSubscriptionOf, type Buyer, lockBuyer } from './lock-buyer';
import { readSaleRules } from './sale-rules';
import {
  withSaleIdempotency,
  type SaleCommandRecord,
} from './sale-idempotency';
import { requireDeskSeller } from './desk-seller';
import { assertExpectedAmount } from './expected-amount';
import { createSaleTransaction } from './sale-transactions';
import { releasePurchaseIntent } from './unfinished-purchases/release-purchase-intent';
import {
  saleStartForGap,
  saleStartsOn,
  withMovedStart,
} from '../health-pause/sale-starts';
import { conflictIfQueued, PaymentRuleError } from './payment-errors';
import { createPendingPayment } from './pending-payment';
import {
  intentSelect,
  paymentMethods,
  paymentSelect,
  planStartOf,
  toIntentView,
  toPaymentView,
  type CreditActivityEntry,
  type IntentRow,
  type PaymentReview,
  type PaymentRow,
  type PaymentView,
  type PendingPaymentSummary,
  type PurchaseIntentView,
  type ReferralsView,
} from './payment-views';
import {
  invitationOf,
  type InvitationWithoutPass,
} from './referral-invitation';
import {
  scheduleReceiptDeletion,
  settleReservation,
} from './purchase-intent-settlement';

export type { InvitationStatus } from './payment-views';
export type {
  CreditActivityEntry,
  PaymentReview,
  PaymentView,
  PendingPaymentSummary,
  PurchaseIntentView,
  ReferralsView,
} from './payment-views';
import { invoiceColumns, type InvoiceData } from './invoice-data/invoice-data';
import {
  evaluateAllocationEligibility,
  evaluatePurchaseEligibility,
  isSubscriptionEffective,
} from './purchase-eligibility';
import {
  expireSubscription,
  notifyPaymentConfirmed,
  retireVoidedSubscriptions,
} from './subscription-allocation';

import { grantGiftClass } from './allowance-adjustments';
import {
  createFrontDeskTransfer,
  type FrontDeskTransferCommand,
} from './front-desk-transfer';
import {
  loseFounderForGap,
  loseFounderForGapOfSale,
  priceTransferForGap,
} from './founder-gap';
import {
  confirmFounderPlace,
  priceFounderSale,
  readIsFounder,
} from './prisma-founder-membership';
import { auditCashFounderGrant } from './founder-grant-audit';
import {
  holdFounderPlace,
  releaseFounderReservationOf,
} from './founder-reservation';
import {
  collectOwedInviteReward,
  grantInviteReward,
} from './grant-invite-reward';
import { collectOwedCampaignClasses } from './owed-campaign-classes';
import { hasEarlierPlanPayment } from './founder-plan-history';
import { standingPlanWhere } from './gift-class-history';
import { hasPaidPlan } from './host-paid-plan';
import {
  readRewardsWithoutPass,
  type RewardWithoutPass,
} from './reward-without-pass';
import { nextInviteMonth } from './guest-pass';
import { readMonthlyInvites } from './monthly-invites';
import { readWaitingInvitations } from './waiting-invitations';
import { friendWonWhere } from './won-reward';
import { isNextPlanPayment } from './next-plan-payment';
import { listPendingTransfers } from './prisma-pending-payments';
import {
  decisionNames,
  decisionSelect,
  type DecidedPageQuery,
  type DecidedPaymentPage,
  listDecidedTransfers,
} from './prisma-decided-payments';
import {
  observationFieldsOf,
  observationSelect,
  pendingRegularizationReceipt,
} from './observation/observation-read';
import { evaluationSaleSelect, evaluationStartsAtOf } from './evaluation-sale';
import {
  notifyPaymentSubmitted,
  paymentSubmittedKey,
} from './payment-submitted-notice';
import { receiptRejectionMessage } from './receipt-rejection-message';
import { carryPausesToPlan } from './carry-pauses';

type Transaction = Prisma.TransactionClient;

const abbreviateName = (name: string): string => {
  const [first, ...rest] = name.trim().split(/\s+/);
  const surname = rest[0];
  return surname ? `${first} ${surname.charAt(0).toUpperCase()}.` : first;
};

export type PaymentCommandsDependencies = {
  now: () => Date;
  recordNotification?: NotificationRecorder;
};

const hourMilliseconds = 60 * 60 * 1_000;
const purchaseIntentLifetimeMilliseconds = 24 * hourMilliseconds;
// Retained at least 48 hours after the Intent's 24-hour lifetime ends.
const rejectionReasonMaxLength = 300;

const requireClient = (principal: AuthenticatedPrincipal): string => {
  if (principal.identity.kind !== 'client') {
    throw new BookingAccessDeniedError();
  }
  return principal.identity.clientId;
};

const requireAdministrator = (principal: AuthenticatedPrincipal): void => {
  if (
    principal.identity.kind !== 'staff' ||
    principal.identity.role !== 'administrator'
  ) {
    throw new BookingAccessDeniedError();
  }
};

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'P2002';

const rule = (code: PaymentRuleError['code'], message: string) =>
  new PaymentRuleError(code, message);

const normalizeRejectionReason = (reason: string): string => {
  const normalized = reason.trim();
  if (normalized.length === 0 || normalized.length > rejectionReasonMaxLength) {
    throw new Error('Rejection reason is required');
  }
  return normalized;
};

export function createPrismaPaymentCommands(
  prisma: PrismaClient,
  dependencies: PaymentCommandsDependencies,
) {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;
  const freezes = createFreezeCommands(prisma, {
    now: dependencies.now,
    recordNotification,
  });
  const freezeReads = createFreezeReads(prisma, dependencies.now);

  const inSaleTransaction = createSaleTransaction(prisma);

  const withIdempotency = <Result extends Prisma.InputJsonValue>(
    transaction: Transaction,
    record: SaleCommandRecord,
    work: () => Promise<Result>,
  ): Promise<Result> =>
    withSaleIdempotency(transaction, record, dependencies.now, work);

  // Eligibility is judged on what lockBuyer read under the Client's lock; a
  // Subscription that no longer holds is expired here before the new
  // allocation record is created.
  const assertEligible = async (
    transaction: Transaction,
    input: {
      buyer: Buyer;
      planId: string;
      now: Date;
      /** Hiding the Plan does not stop a purchase that is already open. */
      started?: true;
    },
  ) => {
    const { buyer, now } = input;
    const plan = await transaction.plan.findUnique({
      where: { id: input.planId },
      select: {
        id: true,
        name: true,
        durationDays: true,
        weeklyClassCap: true,
        classAllowance: true,
        priceCentavos: true,
        hiddenAt: true,
      },
    });
    const active = await activeSubscriptionOf(transaction, buyer, now);
    const today = todayOf(now);
    const context = { ...buyer, today, activeSubscription: active };
    const eligibility =
      input.started === true
        ? evaluateAllocationEligibility(context)
        : evaluatePurchaseEligibility({ ...context, plan });

    if (eligibility.subscriptionIdToExpire !== null) {
      await expireSubscription(
        transaction,
        eligibility.subscriptionIdToExpire,
        now,
      );
    }

    // evaluatePurchaseEligibility has thrown when there is no such Plan, and a
    // purchase already open references one.
    return { plan: plan!, active, today };
  };

  const loadOwnedIntent = async (
    transaction: Transaction,
    purchaseIntentId: string,
    clientId: string,
  ): Promise<IntentRow> => {
    const intent = await transaction.purchaseIntent.findFirst({
      where: { id: purchaseIntentId, clientId },
      select: intentSelect,
    });
    if (intent === null) {
      throw rule('purchase_intent_not_found', 'Purchase Intent not found');
    }
    if (intent.state !== PurchaseIntentState.OPEN) {
      throw rule('purchase_intent_not_open', 'Purchase Intent is settled');
    }
    if (intent.expiresAt.getTime() <= dependencies.now().getTime()) {
      throw rule('purchase_intent_expired', 'Purchase Intent has expired');
    }
    return intent;
  };

  const recordPaymentAudit = (
    transaction: Transaction,
    input: {
      actionCode: string;
      principal: AuthenticatedPrincipal;
      payment: PaymentRow;
      priorState: PaymentView['state'] | null;
      newState: PaymentView['state'];
      branchId?: string | null;
      now: Date;
    },
  ) => {
    const actor = auditActorOf(input.principal);
    return transaction.auditRecord.create({
      data: {
        actionCode: input.actionCode,
        outcome: AuditOutcome.SUCCEEDED,
        actorKind: AuditActorKind.ACCOUNT,
        actorAccountId: actor.accountId,
        actorRole: actor.role,
        impersonationId: actor.impersonationId,
        targetType: 'payment',
        targetId: input.payment.id,
        branchId: input.branchId ?? null,
        correlationId: input.payment.id,
        occurredAt: input.now,
        metadata: {
          method: paymentMethods[input.payment.method],
          priorState: input.priorState,
          newState: input.newState,
          amountDueCentavos: input.payment.amountDueCentavos,
          creditAppliedCentavos: input.payment.creditAppliedCentavos,
        },
      },
    });
  };

  // A confirmed Payment activates exactly one Subscription. It awards no
  // Credit: the Bs 60 Referral reward is retired (booking ADR-0009), so a
  // pending Referral stays pending.
  const activateSubscription = async (
    transaction: Transaction,
    payment: PaymentRow,
    principal: AuthenticatedPrincipal,
    now: Date,
    founder: boolean,
  ): Promise<string> => {
    const term = subscriptionTermFor(
      payment.startsOn,
      payment.durationDaysSnapshot,
    );
    const closed = await withClosedDays(transaction, term);
    await retireVoidedSubscriptions(transaction, payment.clientId, now);
    const subscription = await transaction.subscription.create({
      data: {
        clientId: payment.clientId,
        planId: payment.planId,
        paymentId: payment.id,
        planNameSnapshot: payment.planNameSnapshot,
        durationDaysSnapshot: payment.durationDaysSnapshot,
        weeklyClassCapSnapshot: payment.weeklyClassCapSnapshot,
        originalClassAllowance: payment.classAllowanceSnapshot,
        remainingClassAllowance: payment.classAllowanceSnapshot,
        startsOn: term.startsOn,
        endsOn: closed.endsOn,
        studioClosureMoves: { create: closed.moves },
        state: SubscriptionState.ACTIVE,
        activatedAt: now,
      },
      select: { id: true },
    });
    await carryPausesToPlan(transaction, {
      clientId: payment.clientId,
      paymentId: payment.id,
      subscriptionId: subscription.id,
      actor: auditActorOf(principal),
      now,
    });

    // A pending Referral stays pending. Awarding it requires a Credit ledger
    // entry (booking.referrals_state_fields_check), and Credit is retired
    // (PAY-005). The host's reward is the guest-pass class below.
    const author = {
      accountId: principal.accountId,
      role: auditActorOf(principal).role,
    };
    await collectOwedInviteReward(transaction, {
      hostClientId: payment.clientId,
      subscriptionId: subscription.id,
      author,
      now,
      correlationId: payment.id,
    });
    await collectOwedCampaignClasses(transaction, {
      clientId: payment.clientId,
      subscriptionId: subscription.id,
      author,
      now,
      correlationId: payment.id,
    });
    await grantInviteReward(transaction, {
      friendClientId: payment.clientId,
      author,
      now,
      correlationId: payment.id,
      recordNotification,
    });

    await grantGiftClass(transaction, {
      clientId: payment.clientId,
      subscriptionId: subscription.id,
      paymentId: payment.id,
      method: paymentMethods[payment.method],
      // Only a Plan on sale can be sold; hiding it before the review never
      // takes the gift away (FIX-021).
      hidden: false,
      priceCentavos: payment.planPriceCentavos,
      founder,
      classAllowance: payment.classAllowanceSnapshot,
      earlierPlan: await hasEarlierPlanPayment(transaction, {
        clientId: payment.clientId,
        paymentId: payment.id,
      }),
      authorAccountId: principal.accountId,
      authorRole: auditActorOf(principal).role,
      now,
    });

    return subscription.id;
  };

  // A cash Payment is created confirmed by its collector for the full Plan
  // price, and the Subscription activates at once.
  const settleCashPayment = async (
    transaction: Transaction,
    input: {
      clientId: string;
      planId: string;
      startsOn?: string;
      principal: AuthenticatedPrincipal;
      branchId: string;
      invoiceData?: InvoiceData | null;
      expectedAmountCentavos?: number;
    },
  ): Promise<{ id: string }> => {
    const now = dependencies.now();
    const buyer = await lockBuyer(transaction, {
      clientId: input.clientId,
      now,
    });
    const { plan, active, today } = await assertEligible(transaction, {
      buyer,
      planId: input.planId,
      now,
    });
    const rules = await readSaleRules(transaction);
    const allocated = allocateStartDate({
      today,
      requested: parseRequestedStartDate(input.startsOn),
      rules,
      active,
      futureSubscriptionId: buyer.futureSubscriptionId,
    });
    const lostToGap = await loseFounderForGap(transaction, {
      clientId: input.clientId,
      nextStart: allocated.startsOn,
      today,
      now,
      rules,
      held: buyer.heldFounder,
    });
    const priced = await priceFounderSale(transaction, {
      clientId: input.clientId,
      classAllowance: plan.classAllowance,
      priceCentavos: plan.priceCentavos,
      creditAppliedCentavos: 0,
      now,
      courtesy: false,
      hidden: plan.hiddenAt !== null,
      activate: true,
      rules,
      held: lostToGap ? undefined : buyer.heldFounder,
      earlierPlanPayment: buyer.earlierPlanPayment,
    });
    assertExpectedAmount({
      expected: input.expectedAmountCentavos,
      plan,
      priced,
      buyer,
      discountPercent: rules.founderDiscountPercent,
      lowerIsFine: false,
    });

    const payment = await transaction.payment.create({
      data: {
        clientId: input.clientId,
        planId: plan.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        weeklyClassCapSnapshot: plan.weeklyClassCap,
        classAllowanceSnapshot: plan.classAllowance,
        planPriceCentavos: plan.priceCentavos,
        creditAppliedCentavos: 0,
        discountCentavos: priced.discountCentavos,
        discountReason: priced.discountReason,
        amountDueCentavos: priced.amountDueCentavos,
        startsOn: allocated.startsOn,
        method: PaymentMethod.CASH,
        state: PaymentState.CONFIRMED,
        collectedAtBranchId: input.branchId,
        submittedByAccountId: input.principal.accountId,
        submittedAt: now,
        decidedByAccountId: input.principal.accountId,
        decidedAt: now,
        createdAt: now,
        ...invoiceColumns(input.invoiceData),
      },
      select: paymentSelect,
    });
    await confirmFounderPlace(transaction, {
      clientId: input.clientId,
      paymentId: payment.id,
      now,
    });
    await auditCashFounderGrant(transaction, {
      clientId: input.clientId,
      paymentId: payment.id,
      now,
    });

    if (
      allocated.subscriptionIdToEndEarly !== null &&
      allocated.endsOn !== undefined
    ) {
      await endSubscriptionEarly(transaction, {
        subscriptionId: allocated.subscriptionIdToEndEarly,
        endsOn: allocated.endsOn,
        startsOn: allocated.startsOn,
        principal: input.principal,
        now,
        paymentId: payment.id,
      });
    }
    const subscriptionId = await activateSubscription(
      transaction,
      payment,
      input.principal,
      now,
      await readIsFounder(transaction, input.clientId),
    );
    await recordPaymentAudit(transaction, {
      actionCode: 'payment.cash_confirmed',
      principal: input.principal,
      payment,
      priorState: null,
      newState: 'confirmed',
      branchId: input.branchId,
      now,
    });
    await notifyPaymentConfirmed(recordNotification, transaction, {
      clientId: input.clientId,
      paymentId: payment.id,
      subscriptionId,
      now,
    });

    return { id: payment.id };
  };

  const recordCashPayment = async (
    {
      // Left out of the stored request: a retry of a sale already recorded is
      // that sale, whatever amount the screen shows by then.
      expectedAmountCentavos,
      ...command
    }: {
      clientId: string;
      planId: string;
      branchId: string;
      startsOn?: string;
      invoiceData?: InvoiceData | null;
      expectedAmountCentavos?: number;
    },
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<PaymentView> => {
    requireDeskSeller(principal, command.branchId);

    const stored = await inSaleTransaction((transaction) =>
      withIdempotency(
        transaction,
        {
          accountId: principal.accountId,
          command: 'record_cash_payment',
          idempotencyKey,
          request: command,
        },
        () =>
          settleCashPayment(transaction, {
            clientId: command.clientId,
            planId: command.planId,
            startsOn: command.startsOn,
            principal,
            branchId: command.branchId,
            invoiceData: command.invoiceData,
            expectedAmountCentavos,
          }),
      ),
    );

    return readPaymentView(stored.id);
  };

  // Deprecated with Credit (PAY-005): a store build from before it calls this
  // only when Credit covers the price, which it no longer ever does.
  const completeCreditPurchase = (
    principal: AuthenticatedPrincipal,
  ): Promise<PaymentView> => {
    requireClient(principal);
    return Promise.reject(
      rule('credit_insufficient', 'Credit was retired and covers no Plan'),
    );
  };

  const readPaymentView = async (paymentId: string): Promise<PaymentView> =>
    toPaymentView(
      await withMovedStart(
        prisma,
        await prisma.payment.findUniqueOrThrow({
          where: { id: paymentId },
          select: paymentSelect,
        }),
      ),
    );

  const readIntentView = async (
    intentId: string,
  ): Promise<PurchaseIntentView> =>
    toIntentView(
      await withMovedStart(
        prisma,
        await prisma.purchaseIntent.findUniqueOrThrow({
          where: { id: intentId },
          select: intentSelect,
        }),
      ),
    );

  const createPurchaseIntent = async (
    command: {
      planId: string;
      startsOn?: string;
      expectedAmountCentavos?: number;
    },
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<PurchaseIntentView> => {
    const clientId = requireClient(principal);

    try {
      const stored = await inSaleTransaction((transaction) =>
        withIdempotency(
          transaction,
          {
            accountId: principal.accountId,
            command: 'create_purchase_intent',
            idempotencyKey,
            request: { planId: command.planId, startsOn: command.startsOn },
          },
          async () => {
            const now = dependencies.now();
            const buyer = await lockBuyer(transaction, { clientId, now });
            const { plan, active, today } = await assertEligible(transaction, {
              buyer,
              planId: command.planId,
              now,
            });
            const rules = await readSaleRules(transaction);
            const allocated = allocateStartDate({
              today,
              requested: parseRequestedStartDate(command.startsOn),
              rules,
              active,
              futureSubscriptionId: buyer.futureSubscriptionId,
            });
            const priced = await priceTransferForGap(transaction, {
              clientId,
              nextStart: allocated.startsOn,
              today,
              classAllowance: plan.classAllowance,
              priceCentavos: plan.priceCentavos,
              now,
              hidden: plan.hiddenAt !== null,
              rules,
              held: buyer.heldFounder,
              earlierPlanPayment: buyer.earlierPlanPayment,
            });
            assertExpectedAmount({
              expected: command.expectedAmountCentavos,
              plan,
              priced,
              buyer,
              discountPercent: rules.founderDiscountPercent,
              lowerIsFine: true,
            });

            const intent = await transaction.purchaseIntent.create({
              data: {
                clientId,
                planId: plan.id,
                planNameSnapshot: plan.name,
                durationDaysSnapshot: plan.durationDays,
                weeklyClassCapSnapshot: plan.weeklyClassCap,
                classAllowanceSnapshot: plan.classAllowance,
                planPriceCentavos: plan.priceCentavos,
                creditReservedCentavos: 0,
                discountCentavos: priced.discountCentavos,
                discountReason: priced.discountReason,
                amountDueCentavos: priced.amountDueCentavos,
                startsOn: allocated.startsOn,
                createdByAccountId: principal.accountId,
                createdAt: now,
                expiresAt: new Date(
                  now.getTime() + purchaseIntentLifetimeMilliseconds,
                ),
              },
              select: { id: true },
            });
            if (priced.holdsFounderPlace) {
              await holdFounderPlace(transaction, {
                clientId,
                numberToReserve: priced.numberToReserve,
                now,
                purchaseIntentId: intent.id,
              });
            }
            return { id: intent.id };
          },
        ),
      );

      return readIntentView(stored.id);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw rule(
          'purchase_intent_open_exists',
          'An open Purchase Intent already exists',
        );
      }
      throw error;
    }
  };

  const attachReceipt = async (
    command: { purchaseIntentId: string; imageAssetId: string },
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<PurchaseIntentView> => {
    const clientId = requireClient(principal);

    const stored = await inSaleTransaction((transaction) =>
      withIdempotency(
        transaction,
        {
          accountId: principal.accountId,
          command: 'attach_receipt',
          idempotencyKey,
          request: command,
        },
        async () => {
          const now = dependencies.now();
          await lockBuyer(transaction, { clientId, now });
          const intent = await loadOwnedIntent(
            transaction,
            command.purchaseIntentId,
            clientId,
          );
          const asset = await transaction.imageAsset.findUnique({
            where: { id: command.imageAssetId },
            select: {
              id: true,
              ownerAccountId: true,
              purpose: true,
              state: true,
            },
          });
          if (
            asset === null ||
            asset.ownerAccountId !== principal.accountId ||
            asset.purpose !== ImageAssetPurpose.TRANSFER_RECEIPT
          ) {
            throw rule(
              'payment_receipt_invalid_owner',
              'Receipt does not belong to this Account',
            );
          }
          if (intent.receiptImageAssetId === asset.id) {
            return { id: intent.id };
          }
          if (asset.state !== ImageAssetState.READY) {
            throw rule('payment_receipt_not_ready', 'Receipt is not ready');
          }

          if (intent.receiptImageAssetId !== null) {
            await transaction.imageAsset.update({
              where: { id: intent.receiptImageAssetId },
              data: {
                state: ImageAssetState.READY,
                attachedAt: null,
                deletionDueAt: now,
              },
            });
          }
          await transaction.purchaseIntent.update({
            where: { id: intent.id },
            data: { receiptImageAssetId: asset.id },
          });
          await transaction.imageAsset.update({
            where: { id: asset.id },
            data: {
              state: ImageAssetState.ATTACHED,
              attachedAt: now,
              deletionDueAt: null,
            },
          });

          return { id: intent.id };
        },
      ),
    );

    return readIntentView(stored.id);
  };

  const submitTransfer = async (
    command: { purchaseIntentId: string; invoiceData?: InvoiceData | null },
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<PaymentView> => {
    const clientId = requireClient(principal);

    const stored = await inSaleTransaction((transaction) =>
      withIdempotency(
        transaction,
        {
          accountId: principal.accountId,
          command: 'submit_transfer',
          idempotencyKey,
          request: command,
        },
        async () => {
          const now = dependencies.now();
          const buyer = await lockBuyer(transaction, {
            clientId,
            now,
            ignorePurchaseIntentId: command.purchaseIntentId,
          });
          const intent = await loadOwnedIntent(
            transaction,
            command.purchaseIntentId,
            clientId,
          );
          if (intent.receiptImageAssetId === null) {
            throw rule('payment_receipt_required', 'Attach a receipt first');
          }
          await assertEligible(transaction, {
            buyer,
            planId: intent.planId,
            now,
            started: true,
          });

          const payment = await createPendingPayment(transaction, {
            clientId,
            planId: intent.planId,
            purchaseIntentId: intent.id,
            planNameSnapshot: intent.planNameSnapshot,
            durationDaysSnapshot: intent.durationDaysSnapshot,
            weeklyClassCapSnapshot: intent.weeklyClassCapSnapshot,
            classAllowanceSnapshot: intent.classAllowanceSnapshot,
            planPriceCentavos: intent.planPriceCentavos,
            creditAppliedCentavos: intent.creditReservedCentavos,
            discountCentavos: intent.discountCentavos,
            discountReason: intent.discountReason,
            amountDueCentavos: intent.amountDueCentavos,
            startsOn: intent.startsOn,
            method: PaymentMethod.TRANSFER,
            state: PaymentState.PENDING,
            submittedByAccountId: principal.accountId,
            submittedAt: now,
            createdAt: now,
            ...invoiceColumns(command.invoiceData),
          });
          await transaction.purchaseIntent.update({
            where: { id: intent.id },
            data: { state: PurchaseIntentState.SUBMITTED, submittedAt: now },
          });
          // Only the place this purchase reserved: one the desk's QR holds
          // is not hers yet.
          await transaction.founderMembership.updateMany({
            where: {
              clientId,
              purchaseIntentId: intent.id,
              status: 'RESERVED',
              deletedAt: null,
            },
            data: { paymentId: payment.id },
          });
          await notifyPaymentSubmitted(transaction, recordNotification, {
            paymentId: payment.id,
            now,
          });

          return { id: payment.id };
        },
      ),
    );

    return readPaymentView(stored.id);
  };

  const expirePurchaseIntents = async (): Promise<number> => {
    const now = dependencies.now();
    const due = await prisma.purchaseIntent.findMany({
      where: { state: PurchaseIntentState.OPEN, expiresAt: { lte: now } },
      select: { id: true },
    });
    let expired = 0;

    for (const { id } of due) {
      const released = await inSaleTransaction((transaction) =>
        releasePurchaseIntent(transaction, {
          purchaseIntentId: id,
          now,
          actor: { kind: CreditLedgerActorKind.WORKER, accountId: null },
        }),
      );
      if (released !== null) expired += 1;
    }

    return expired;
  };

  const loadTransferPayment = async (
    transaction: Transaction,
    paymentId: string,
  ): Promise<PaymentRow> => {
    const payment = await transaction.payment.findUnique({
      where: { id: paymentId },
      select: paymentSelect,
    });
    if (payment === null) {
      throw rule('payment_not_found', 'Payment not found');
    }
    if (payment.method !== PaymentMethod.TRANSFER) {
      throw rule('payment_not_pending', 'Only transfer Payments are reviewed');
    }
    return payment;
  };

  const confirmTransfer = async (
    command: { paymentId: string },
    principal: AuthenticatedPrincipal,
  ): Promise<PaymentView> => {
    requireAdministrator(principal);

    const paymentId = await inSaleTransaction(async (transaction) => {
      const payment = await loadTransferPayment(transaction, command.paymentId);
      await settleReviewNotices(transaction, {
        businessEventKey: paymentSubmittedKey(payment.id),
        settledAt: dependencies.now(),
      });
      if (payment.kind === PaymentKind.EVALUATION) {
        const settings =
          await transaction.studioSettingsVersion.findFirstOrThrow({
            orderBy: { version: 'desc' },
            select: { nutritionistFeeCentavos: true },
          });
        await decideEvaluationTransfer(transaction, recordNotification, {
          paymentId: payment.id,
          principal,
          now: dependencies.now(),
          feeCentavos: settings.nutritionistFeeCentavos,
          decision: 'confirm',
        });
        return payment.id;
      }
      if (payment.state === PaymentState.CONFIRMED) return payment.id;
      if (payment.state === PaymentState.REJECTED) {
        throw rule(
          'payment_confirmation_conflict',
          'Payment was already rejected',
        );
      }

      const now = dependencies.now();
      const buyer = await lockBuyer(transaction, {
        clientId: payment.clientId,
        now,
      });
      const active = await activeSubscriptionOf(transaction, buyer, now);
      const rules = await readSaleRules(transaction);
      const today = todayOf(now);
      const startsOn = startsOnAtConfirmation(
        await saleStartsOn(transaction, payment),
        today,
      );
      const allocated = conflictIfQueued(() =>
        allocateStartDate({
          requested: startsOn,
          today,
          rules,
          active,
          futureSubscriptionId: buyer.futureSubscriptionId,
          sold: true,
        }),
      );
      if (allocated.startsOn.getTime() !== startsOn.getTime()) {
        throw rule(
          'payment_confirmation_conflict',
          'The committed Start Date no longer matches the renewal',
        );
      }
      if (
        active !== null &&
        active.endsOn.getTime() < today.getTime() &&
        !isSubscriptionEffective(active, today)
      ) {
        await expireSubscription(transaction, active.id, now);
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

      if (startsOn.getTime() !== payment.startsOn.getTime()) {
        await recordStartDateMoved(transaction, {
          paymentId: payment.id,
          clientId: payment.clientId,
          soldStartsOn: payment.startsOn,
          startsOn,
          principal,
          now,
        });
      }
      // The gap is judged on the date she bought for: a late review is the
      // studio's delay, never hers.
      await loseFounderForGapOfSale(transaction, {
        paymentId: payment.id,
        clientId: payment.clientId,
        nextStart: await saleStartForGap(transaction, payment),
        today,
        now,
        rules,
      });
      await transaction.payment.update({
        where: { id: payment.id },
        data: {
          state: PaymentState.CONFIRMED,
          decidedByAccountId: principal.accountId,
          decidedAt: now,
        },
      });
      await settleReservation(transaction, {
        purchaseIntentId: payment.purchaseIntentId!,
        outcome: 'spent',
        now,
        actor: {
          kind: CreditLedgerActorKind.ACCOUNT,
          accountId: principal.accountId,
        },
        correlationId: payment.id,
      });
      await confirmFounderPlace(transaction, {
        clientId: payment.clientId,
        paymentId: payment.id,
        now,
      });
      const subscriptionId = await activateSubscription(
        transaction,
        { ...payment, startsOn },
        principal,
        now,
        await readIsFounder(transaction, payment.clientId),
      );
      if (
        allocated.classesMove !== undefined &&
        allocated.subscriptionIdToEndEarly !== null
      ) {
        await moveReturnedClasses(
          transaction,
          {
            clientId: payment.clientId,
            paymentId: payment.id,
            actor: auditActorOf(principal),
            now,
          },
          {
            from: allocated.subscriptionIdToEndEarly,
            to: subscriptionId,
            startsOn,
            classes: allocated.classesMove,
          },
        );
      }
      await recordPaymentAudit(transaction, {
        actionCode: 'payment.transfer_confirmed',
        principal,
        payment,
        priorState: 'pending',
        newState: 'confirmed',
        now,
      });
      const intent = await transaction.purchaseIntent.findUnique({
        where: { id: payment.purchaseIntentId! },
        select: { receiptImageAssetId: true },
      });
      await scheduleReceiptDeletion(
        transaction,
        intent?.receiptImageAssetId ?? null,
        now,
        true,
      );
      await notifyPaymentConfirmed(recordNotification, transaction, {
        clientId: payment.clientId,
        paymentId: payment.id,
        subscriptionId,
        now,
      });

      return payment.id;
    });

    return readPaymentView(paymentId);
  };

  const rejectTransfer = async (
    command: { paymentId: string; reason: string },
    principal: AuthenticatedPrincipal,
  ): Promise<PaymentView> => {
    requireAdministrator(principal);
    const reason = normalizeRejectionReason(command.reason);

    const paymentId = await inSaleTransaction(async (transaction) => {
      const payment = await loadTransferPayment(transaction, command.paymentId);
      await settleReviewNotices(transaction, {
        businessEventKey: paymentSubmittedKey(payment.id),
        settledAt: dependencies.now(),
      });
      if (payment.kind === PaymentKind.EVALUATION) {
        await decideEvaluationTransfer(transaction, recordNotification, {
          paymentId: payment.id,
          principal,
          now: dependencies.now(),
          feeCentavos: 0,
          decision: 'reject',
          reason,
        });
        return payment.id;
      }
      if (payment.state === PaymentState.REJECTED) {
        if (payment.rejectionReason === reason) return payment.id;
        throw rule(
          'payment_confirmation_conflict',
          'Payment was already rejected with another reason',
        );
      }
      if (payment.state === PaymentState.CONFIRMED) {
        throw rule(
          'payment_confirmation_conflict',
          'Payment was already confirmed',
        );
      }

      const now = dependencies.now();
      await lockBuyer(transaction, { clientId: payment.clientId, now });
      await transaction.payment.update({
        where: { id: payment.id },
        data: {
          state: PaymentState.REJECTED,
          decidedByAccountId: principal.accountId,
          decidedAt: now,
          rejectionReason: reason,
        },
      });
      await settleReservation(transaction, {
        purchaseIntentId: payment.purchaseIntentId!,
        outcome: 'released',
        now,
        actor: {
          kind: CreditLedgerActorKind.ACCOUNT,
          accountId: principal.accountId,
        },
        correlationId: payment.id,
      });
      await releaseFounderReservationOf(transaction, {
        paymentId: payment.id,
        now,
      });
      await recordPaymentAudit(transaction, {
        actionCode: 'payment.transfer_rejected',
        principal,
        payment,
        priorState: 'pending',
        newState: 'rejected',
        now,
      });
      const intent = await transaction.purchaseIntent.findUnique({
        where: { id: payment.purchaseIntentId! },
        select: { receiptImageAssetId: true },
      });
      await scheduleReceiptDeletion(
        transaction,
        intent?.receiptImageAssetId ?? null,
        now,
        true,
      );
      const client = await transaction.client.findUniqueOrThrow({
        where: { id: payment.clientId },
        select: { account: { select: { id: true } } },
      });
      if (client.account !== null) {
        await recordNotification(transaction, {
          accountId: client.account.id,
          category: 'subscription_payment',
          type: 'payment_rejected',
          businessEventKey: `payment-rejected:${payment.id}`,
          title: 'Comprobante rechazado',
          message: receiptRejectionMessage(
            reason,
            'Sube uno nuevo para activar tu plan.',
          ),
          destination: { type: 'payment', id: payment.id },
          occurredAt: now,
        });
      }

      return payment.id;
    });

    return readPaymentView(paymentId);
  };

  const readOpenPurchaseIntent = async (
    principal: AuthenticatedPrincipal,
  ): Promise<PurchaseIntentView | null> => {
    const clientId = requireClient(principal);
    const intent = await prisma.purchaseIntent.findFirst({
      where: {
        clientId,
        state: PurchaseIntentState.OPEN,
        expiresAt: { gt: dependencies.now() },
      },
      select: intentSelect,
    });
    return intent === null
      ? null
      : toIntentView(await withMovedStart(prisma, intent));
  };

  const readCurrentPayment = async (
    principal: AuthenticatedPrincipal,
  ): Promise<PaymentView | null> => {
    const clientId = requireClient(principal);
    const payment = await prisma.payment.findFirst({
      where: { clientId, kind: PaymentKind.PLAN },
      orderBy: [{ submittedAt: 'desc' }, { id: 'desc' }],
      select: paymentSelect,
    });
    return payment === null
      ? null
      : toPaymentView(await withMovedStart(prisma, payment));
  };

  // Credit is retired (booking ADR-0009): store builds from before PAY-005
  // still read it, so it reads as zero with no activity; old ledger rows stay.
  const readCreditSummary = (
    principal: AuthenticatedPrincipal,
  ): Promise<CreditSummary> => {
    requireClient(principal);
    return Promise.resolve({ availableCentavos: 0, reservedCentavos: 0 });
  };

  const readCreditActivity = (
    principal: AuthenticatedPrincipal,
  ): Promise<CreditActivityEntry[]> => {
    requireClient(principal);
    return Promise.resolve([]);
  };

  // Referred Clients appear as first name plus surname initial only.
  const readReferrals = async (
    principal: AuthenticatedPrincipal,
  ): Promise<ReferralsView> => {
    const clientId = requireClient(principal);
    const now = dependencies.now();
    const [client, codeActive, month, referrals] = await Promise.all([
      prisma.client.findUniqueOrThrow({
        where: { id: clientId },
        select: { referralCode: true },
      }),
      hasPaidPlan(prisma, clientId, now),
      readMonthlyInvites(prisma, { hostClientId: clientId, at: now }),
      prisma.referral.findMany({
        where: { referrerClientId: clientId },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
        select: {
          state: true,
          createdAt: true,
          awardedAt: true,
          awardCentavos: true,
          referred: {
            select: {
              id: true,
              name: true,
              guestPassesReceived: {
                where: { deletedAt: null },
                select: { bookingId: true, rewardedAt: true, rewardOwed: true },
                take: 1,
              },
              account: {
                where: friendWonWhere.account,
                select: { id: true },
              },
              acquisitions: {
                where: { deletedAt: null, referrerClientId: clientId },
                select: { id: true },
                take: 1,
              },
              payments: {
                where: standingPlanWhere,
                select: { id: true },
                take: 1,
              },
            },
          },
        },
      }),
    ]);

    const passless = referrals
      .filter(({ referred }) => referred.guestPassesReceived.length === 0)
      .map(({ referred }) => referred.id);
    const [waiting, rewarded] =
      passless.length === 0
        ? [[], new Map<string, RewardWithoutPass>()]
        : await Promise.all([
            readWaitingInvitations(prisma, clientId, now),
            readRewardsWithoutPass(prisma, passless),
          ]);
    const waits = new Set(waiting.map(({ friendClientId }) => friendClientId));
    const withoutPassOf = ({
      id,
      account,
      payments,
      acquisitions,
    }: (typeof referrals)[number]['referred']): InvitationWithoutPass => {
      const bought = account !== null && payments.length > 0;
      const reward = rewarded.get(id);
      // The desk may have given the code of another host: the class is theirs.
      const hers =
        reward === undefined
          ? bought && acquisitions.length > 0
          : reward.clientId === clientId;
      return {
        waits: waits.has(id),
        bought,
        inviteReward: !hers
          ? 'none'
          : reward === undefined
            ? 'owed'
            : 'granted',
      };
    };

    return {
      referralCode: client.referralCode,
      codeActive,
      monthlyInviteLimit: month.limit,
      monthlyFreeClassesGiven: month.given,
      monthlyInvitesLeft: month.left,
      ...(month.left > 0
        ? {}
        : { nextInviteOn: nextInviteMonth(now).toISOString().slice(0, 10) }),
      referrals: referrals.map((referral) => {
        return {
          referredClientId: referral.referred.id,
          referredName: abbreviateName(referral.referred.name),
          state:
            referral.state === ReferralState.AWARDED ? 'awarded' : 'pending',
          ...invitationOf(
            referral.referred.guestPassesReceived[0] ?? null,
            withoutPassOf(referral.referred),
          ),
          createdAt: referral.createdAt,
          awardedAt: referral.awardedAt,
          awardCentavos: referral.awardCentavos,
        };
      }),
    };
  };

  // The receipt bytes themselves are read by `prisma-receipt-read.ts`.
  const receiptSelect = {
    id: true,
    deletedAt: true,
    declaredMediaType: true,
    verifiedMediaType: true,
  } as const;

  const listPendingPayments = async (
    principal: AuthenticatedPrincipal,
  ): Promise<PendingPaymentSummary[]> => {
    requireAdministrator(principal);
    return listPendingTransfers(prisma);
  };

  // Follow-up 329: the transfers already decided, with who decided them.
  const listDecidedPayments = async (
    principal: AuthenticatedPrincipal,
    page: DecidedPageQuery,
  ): Promise<DecidedPaymentPage> => {
    requireAdministrator(principal);
    return listDecidedTransfers(prisma, page);
  };

  const loadReview = async (paymentId: string) => {
    const row = await prisma.payment.findUnique({
      where: { id: paymentId },
      select: {
        ...paymentSelect,
        client: clientNameSelect,
        invoiceTaxId: true,
        invoiceName: true,
        purchaseIntent: {
          select: { receiptImageAsset: { select: receiptSelect } },
        },
        receiptImageAsset: { select: receiptSelect },
        ...evaluationSaleSelect,
        ...decisionSelect,
        ...observationSelect,
      },
    });
    if (row === null) throw rule('payment_not_found', 'Payment not found');
    return withMovedStart(prisma, row);
  };

  const readPaymentReview = async (
    command: { paymentId: string },
    principal: AuthenticatedPrincipal,
  ): Promise<PaymentReview> => {
    requireAdministrator(principal);
    const row = await loadReview(command.paymentId);
    // Booking ADR-0015: a Regularization's receipt replaces the first one.
    const receipt = evaluationReceiptOf(
      pendingRegularizationReceipt(row) ??
        row.receiptImageAsset ??
        row.purchaseIntent?.receiptImageAsset,
    );
    const view = toPaymentView(row);
    const kind = row.kind === 'EVALUATION' ? 'evaluation' : 'plan';
    return {
      ...view,
      ...clientNameAndPhoto(row.client),
      // Follow-up 329: who decided it and, once voided, who voided it.
      ...decisionNames(row),
      ...observationFieldsOf(row),
      kind,
      ...evaluationStartsAtOf(row),
      nextPlan: await isNextPlanPayment(
        prisma,
        { ...view, clientId: row.clientId, startsOn: planStartOf(row), kind },
        dependencies.now(),
      ),
      // FIX-044: S12 shows whether she asked for an invoice, and in whose name.
      invoiceData:
        row.invoiceTaxId === null || row.invoiceName === null
          ? null
          : { taxId: row.invoiceTaxId, name: row.invoiceName },
      receipt:
        receipt === null
          ? null
          : {
              imageAssetId: receipt.imageAssetId,
              mediaType: receipt.mediaType,
            },
    };
  };

  return {
    createPurchaseIntent,
    attachReceipt,
    listPendingPayments,
    listDecidedPayments,
    readPaymentReview,
    submitTransfer,
    expirePurchaseIntents,
    confirmTransfer,
    rejectTransfer,
    recordCashPayment,
    requestFreeze: freezes.requestFreeze,
    decideFreeze: freezes.decideFreeze,
    withdrawFreeze: freezes.withdrawFreeze,
    listRequestedFreezes: freezeReads.listRequestedFreezes,
    listDecidedFreezes: freezeReads.listDecidedFreezes,
    readFreezeReview: freezeReads.readFreezeReview,
    recordFrontDeskTransfer: (
      command: FrontDeskTransferCommand,
      principal: AuthenticatedPrincipal,
      idempotencyKey: string,
    ) =>
      createFrontDeskTransfer(prisma, {
        now: dependencies.now,
        recordNotification,
      })
        .record(command, principal, idempotencyKey)
        .then((stored) => readPaymentView(stored.id)),
    completeCreditPurchase,
    readOpenPurchaseIntent,
    readCurrentPayment,
    readCreditSummary,
    readCreditActivity,
    readReferrals,
  };
}

export type PaymentCommands = ReturnType<typeof createPrismaPaymentCommands>;
