import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  AuditActorKind,
  AuditOutcome,
  CreditLedgerActorKind,
  CreditLedgerEntryKind,
  ImageAssetPurpose,
  ImageAssetState,
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
} from '../../generated/prisma/client';
import { auditActorOf } from '../../system-identity/authentication/audit-actor';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { recordNotification as defaultNotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { requireDeskSeller } from './desk-seller';
import { quoteDeskTransfer } from './desk-transfer-quote';
import { PaymentRuleError } from './payment-errors';
import { createPendingPayment } from './pending-payment';
import { notifyPaymentSubmitted } from './payment-submitted-notice';
import { expireSubscription } from './subscription-allocation';
import { withSaleIdempotency } from './sale-idempotency';
import { createSaleTransaction } from './sale-transactions';
import { holdFounderPlace } from './founder-reservation';
import { invoiceColumns, type InvoiceData } from './invoice-data/invoice-data';

const hour = 60 * 60 * 1_000;
const intentLifetime = 24 * hour;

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
  expectedAmountCentavos?: number;
};

export const createFrontDeskTransfer = (
  prisma: PrismaClient,
  dependencies: { now: () => Date; recordNotification?: NotificationRecorder },
) => {
  const recordNotification =
    dependencies.recordNotification ?? defaultNotificationRecorder;

  const record = async (
    { expectedAmountCentavos, ...command }: FrontDeskTransferCommand,
    principal: AuthenticatedPrincipal,
    idempotencyKey: string,
  ): Promise<{ id: string }> => {
    requireDeskSeller(principal, command.branchId);
    const audit = auditActorOf(principal);

    const submit = async (
      transaction: Prisma.TransactionClient,
    ): Promise<{ id: string }> => {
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

      // The same eligibility and Start Date as the Client's own
      // transfer (H5): only a Plan whose term has passed expires now. One
      // still in its term is shortened at confirmation, so a rejected
      // receipt leaves her Plan and its extra classes as they were.
      const {
        plan,
        priced,
        allocated,
        reserved,
        amountDueCentavos,
        subscriptionIdToExpire,
      } = await quoteDeskTransfer(transaction, {
        ...command,
        expectedAmountCentavos,
        now,
      });
      if (subscriptionIdToExpire !== null) {
        await expireSubscription(transaction, subscriptionIdToExpire, now);
      }
      const intent = await transaction.purchaseIntent.create({
        data: {
          clientId: command.clientId,
          planId: plan.id,
          planNameSnapshot: plan.name,
          durationDaysSnapshot: plan.durationDays,
          weeklyClassCapSnapshot: plan.weeklyClassCap,
          classAllowanceSnapshot: plan.classAllowance,
          planPriceCentavos: plan.priceCentavos,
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
        planId: plan.id,
        purchaseIntentId: intent.id,
        planNameSnapshot: plan.name,
        durationDaysSnapshot: plan.durationDays,
        weeklyClassCapSnapshot: plan.weeklyClassCap,
        classAllowanceSnapshot: plan.classAllowance,
        planPriceCentavos: plan.priceCentavos,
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
      if (priced.holdsFounderPlace) {
        await holdFounderPlace(transaction, {
          clientId: command.clientId,
          numberToReserve: priced.numberToReserve,
          now,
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
      return { id: payment.id };
    };

    return createSaleTransaction(prisma)((transaction) =>
      withSaleIdempotency(
        transaction,
        {
          accountId: principal.accountId,
          command: 'record_front_desk_transfer',
          idempotencyKey,
          request: command,
        },
        dependencies.now,
        () => submit(transaction),
      ),
    );
  };

  return { record };
};
