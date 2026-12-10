import { createHash } from 'node:crypto';
import type { PrismaClient } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  CreditLedgerActorKind,
  CreditLedgerEntryKind,
  ImageAssetPurpose,
  ImageAssetState,
  PaymentKind,
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
} from '../../generated/prisma/client';
import { toPrismaBytes } from '../../database/prisma-bytes';
import { retrySerializable } from '../../database/retry-serializable';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { recordNotification as defaultNotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../commands/create-booking';
import { PaymentRuleError } from './payment-errors';
import { createPendingPayment } from './pending-payment';
import { notifyPaymentSubmitted } from './payment-submitted-notice';
import { summarizeCredit } from './credit-summary';
import {
  allocateStartDate,
  loadFutureSubscriptionId,
  parseRequestedStartDate,
  readStartDateRules,
  todayOf,
} from './prisma-start-date-allocation';
import {
  expireSubscription,
  loadActiveSubscription,
} from './subscription-allocation';
import { evaluatePurchaseEligibility } from './purchase-eligibility';
import { priceTransferForGap } from './founder-gap';
import { repointFounderReservation } from './founder-reservation';
import { invoiceColumns, type InvoiceData } from './invoice-data/invoice-data';

const hour = 60 * 60 * 1_000;
const intentLifetime = 24 * hour;
const idempotencyRetention = 72 * hour;

const rule = (code: PaymentRuleError['code'], message: string) =>
  new PaymentRuleError(code, message);

// An Assistant's front-desk QR: the receipt is photographed, the Payment
// stays pending, and the Administrator approves it as an in-app QR
// (decisions §4.2). Cash keeps its own command.
/** What the Assistant sends from S10 QR; no Invoice Data is «Sin factura». */
export type FrontDeskTransferCommand = {
  clientId: string;
  planId: string;
  branchId: string;
  imageAssetId: string;
  startsOn?: string;
  invoiceData?: InvoiceData | null;
};

export const createFrontDeskTransfer = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; recordNotification?: NotificationRecorder },
) => {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;

  const record = async (
    command: FrontDeskTransferCommand,
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<{ id: string }> => {
    if (
      principal.identity.kind !== 'staff' ||
      // Staff usability 3.3: the Coordinator sells too (owner, 2026-12-05).
      (principal.identity.role !== 'assistant' &&
        principal.identity.role !== 'coordinator' &&
        principal.identity.role !== 'administrator')
    ) {
      throw new BookingAccessDeniedError();
    }
    if (
      principal.identity.role === 'assistant' &&
      !principal.identity.branchIds.includes(command.branchId)
    ) {
      throw rule('branch_not_assigned', 'Branch is not assigned');
    }
    const audit = auditActorOf(principal);

    return retrySerializable(() =>
      prisma.$transaction(
        async (transaction) => {
          const replay = await transaction.idempotencyRecord.findFirst({
            where: {
              accountId: principal.accountId,
              command: 'record_front_desk_transfer',
              idempotencyKey,
              deletedAt: null,
            },
            select: { responseBody: true },
          });
          if (replay !== null) return replay.responseBody as { id: string };

          await transaction.$queryRaw`SELECT "id" FROM "booking"."clients" WHERE "id" = ${command.clientId}::uuid FOR UPDATE`;
          const now = dependencies.now();
          const asset = await transaction.imageAsset.findUnique({
            where: { id: command.imageAssetId },
            select: { ownerAccountId: true, purpose: true, state: true },
          });
          if (
            asset === null ||
            asset.ownerAccountId !== principal.accountId ||
            asset.purpose !== ImageAssetPurpose.TRANSFER_RECEIPT
          ) {
            throw rule('payment_receipt_invalid_owner', 'Receipt is not hers');
          }
          if (asset.state !== ImageAssetState.READY) {
            throw rule('payment_receipt_not_ready', 'Receipt is not ready');
          }

          const [plan, active, openIntent, pending] = await Promise.all([
            transaction.plan.findUnique({
              where: { id: command.planId },
              select: {
                id: true,
                name: true,
                durationDays: true,
                weeklyClassCap: true,
                classAllowance: true,
                priceCentavos: true,
                hiddenAt: true,
              },
            }),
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
          // The same eligibility and Start Date as the Client's own
          // transfer (H5): only a Plan whose term has passed expires now. One
          // still in its term is shortened at confirmation, so a rejected
          // receipt leaves her Plan and its extra classes as they were.
          const today = todayOf(now);
          const futureSubscriptionId = await loadFutureSubscriptionId(
            transaction,
            command.clientId,
            today,
          );
          const eligibility = evaluatePurchaseEligibility({
            today,
            plan,
            activeSubscription: active,
            futureSubscriptionId,
            openPurchaseIntentId: openIntent?.id ?? null,
            pendingPaymentId: pending?.id ?? null,
          });
          if (eligibility.subscriptionIdToExpire !== null) {
            await expireSubscription(
              transaction,
              eligibility.subscriptionIdToExpire,
              now,
            );
          }
          const allocated = allocateStartDate({
            today,
            requested: parseRequestedStartDate(command.startsOn),
            rules: await readStartDateRules(transaction),
            active,
            futureSubscriptionId,
          });
          const entries = await transaction.creditLedgerEntry.findMany({
            where: { clientId: command.clientId },
            select: { kind: true, amountCentavos: true },
          });
          const credit = summarizeCredit(
            entries.map((entry) => ({
              kind: entry.kind.toLowerCase() as Lowercase<CreditLedgerEntryKind>,
              amountCentavos: entry.amountCentavos,
            })),
          );
          const priced = await priceTransferForGap(transaction, {
            clientId: command.clientId,
            nextStart: allocated.startsOn,
            today,
            classAllowance: plan!.classAllowance,
            priceCentavos: plan!.priceCentavos,
            now,
            hidden: plan!.hiddenAt !== null,
          });
          const reserved = Math.min(
            credit.availableCentavos,
            plan!.priceCentavos - priced.discountCentavos,
          );
          const amountDueCentavos =
            plan!.priceCentavos - priced.discountCentavos - reserved;
          const intent = await transaction.purchaseIntent.create({
            data: {
              clientId: command.clientId,
              planId: plan!.id,
              planNameSnapshot: plan!.name,
              durationDaysSnapshot: plan!.durationDays,
              weeklyClassCapSnapshot: plan!.weeklyClassCap,
              classAllowanceSnapshot: plan!.classAllowance,
              planPriceCentavos: plan!.priceCentavos,
              creditReservedCentavos: reserved,
              discountCentavos: priced.discountCentavos,
              discountReason: priced.discountReason,
              amountDueCentavos,
              startsOn: allocated.startsOn,
              receiptImageAssetId: command.imageAssetId,
              state: PurchaseIntentState.SUBMITTED,
              createdByAccountId: principal.accountId,
              createdAt: now,
              expiresAt: new Date(now.getTime() + intentLifetime),
              submittedAt: now,
            },
            select: { id: true },
          });
          if (priced.discountReason === 'founder') {
            await repointFounderReservation(transaction, {
              clientId: command.clientId,
              purchaseIntentId: intent.id,
            });
          }
          if (reserved > 0) {
            const reservation = await transaction.creditReservation.create({
              data: {
                clientId: command.clientId,
                amountCentavos: reserved,
                purchaseIntentId: intent.id,
                reservedAt: now,
              },
              select: { id: true },
            });
            await transaction.creditLedgerEntry.create({
              data: {
                clientId: command.clientId,
                kind: CreditLedgerEntryKind.PAYMENT_RESERVATION,
                amountCentavos: reserved,
                occurredAt: now,
                reservationId: reservation.id,
                actorKind: CreditLedgerActorKind.ACCOUNT,
                actorAccountId: principal.accountId,
                correlationId: intent.id,
              },
            });
          }
          await transaction.imageAsset.update({
            where: { id: command.imageAssetId },
            data: {
              state: ImageAssetState.ATTACHED,
              attachedAt: now,
              deletionDueAt: null,
            },
          });
          const payment = await createPendingPayment(transaction, {
            clientId: command.clientId,
            planId: plan!.id,
            purchaseIntentId: intent.id,
            planNameSnapshot: plan!.name,
            durationDaysSnapshot: plan!.durationDays,
            weeklyClassCapSnapshot: plan!.weeklyClassCap,
            classAllowanceSnapshot: plan!.classAllowance,
            planPriceCentavos: plan!.priceCentavos,
            creditAppliedCentavos: reserved,
            discountCentavos: priced.discountCentavos,
            discountReason: priced.discountReason,
            amountDueCentavos,
            startsOn: allocated.startsOn,
            method: PaymentMethod.TRANSFER,
            state: PaymentState.PENDING,
            ...invoiceColumns(command.invoiceData),
            submittedByAccountId: principal.accountId,
            submittedAt: now,
            createdAt: now,
          });
          if (priced.discountReason === 'founder') {
            await repointFounderReservation(transaction, {
              clientId: command.clientId,
              purchaseIntentId: intent.id,
              paymentId: payment.id,
            });
          }
          await notifyPaymentSubmitted(transaction, recordNotification, {
            paymentId: payment.id,
            now,
          });
          await transaction.auditRecord.create({
            data: {
              actionCode: 'payment.front_desk_transfer_submitted',
              outcome: AuditOutcome.SUCCEEDED,
              actorKind: AuditActorKind.ACCOUNT,
              actorAccountId: audit.accountId,
              actorRole: audit.role,
              impersonationId: audit.impersonationId,
              targetType: 'payment',
              targetId: payment.id,
              branchId: command.branchId,
              correlationId: payment.id,
              occurredAt: now,
              metadata: {
                clientId: command.clientId,
                method: 'transfer',
                amountDueCentavos,
              },
            },
          });
          const response = { id: payment.id };
          await transaction.idempotencyRecord.create({
            data: {
              accountId: principal.accountId,
              command: 'record_front_desk_transfer',
              idempotencyKey,
              requestHash: toPrismaBytes(
                createHash('sha256').update(JSON.stringify(command)).digest(),
              ),
              responseStatus: 201,
              responseBody: response,
              createdAt: now,
              expiresAt: new Date(now.getTime() + idempotencyRetention),
            },
          });
          return response;
        },
        { isolationLevel: 'Serializable' },
      ),
    );
  };

  return { record };
};
