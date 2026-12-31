import type { Prisma } from '../../generated/prisma/client';
import { StaffRole } from '../../generated/prisma/client';
import {
  settleReviewNotices,
  type NotificationRecorder,
} from '../../notifications/prisma-notification-store';

export const paymentSubmittedKey = (paymentId: string): string =>
  `payment-submitted:${paymentId}`;

const paymentExpiringKey = (paymentId: string): string =>
  `payment-expiring:${paymentId}`;

const activeAdministrators = (transaction: Prisma.TransactionClient) =>
  transaction.account.findMany({
    where: {
      activatedAt: { not: null },
      disabledAt: null,
      staffMember: { role: StaffRole.ADMINISTRATOR },
    },
    select: { id: true },
  });

/** Once decided, neither notice of a receipt asks for it any more. */
export const settlePaymentNotices = async (
  transaction: Prisma.TransactionClient,
  input: { paymentId: string; settledAt: Date },
): Promise<void> => {
  for (const businessEventKey of [
    paymentSubmittedKey(input.paymentId),
    paymentExpiringKey(input.paymentId),
  ]) {
    await settleReviewNotices(transaction, {
      businessEventKey,
      settledAt: input.settledAt,
    });
  }
};

/**
 * V07-04 (01-V07-04): a paid Evaluation's receipt about to lapse. It takes the
 * place of its «Comprobante por revisar», so the payment is listed once.
 * Returns how many Administrators it told; none when they know already.
 */
export const notifyPaymentExpiring = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  input: { paymentId: string; expires: string; now: Date },
): Promise<number> => {
  const businessEventKey = paymentExpiringKey(input.paymentId);
  if (
    (await transaction.notification.count({ where: { businessEventKey } })) > 0
  ) {
    return 0;
  }
  const administrators = await activeAdministrators(transaction);
  for (const administrator of administrators) {
    await recordNotification(transaction, {
      accountId: administrator.id,
      category: 'subscription_payment',
      type: 'payment_expiring',
      businessEventKey,
      title: `Un pago vence ${input.expires}`,
      message: 'Revísalo antes de esa hora.',
      destination: { type: 'payment', id: input.paymentId },
      occurredAt: input.now,
    });
  }
  await transaction.notification.updateMany({
    where: {
      businessEventKey: paymentSubmittedKey(input.paymentId),
      deletedAt: null,
    },
    data: { deletedAt: input.now },
  });
  return administrators.length;
};

// «Comprobante por revisar» on every active Administrator's bell. The key
// dedupes a repeated receipt; the decision settles it (walkthrough n.º 13).
export const notifyPaymentSubmitted = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  input: { paymentId: string; now: Date; businessEventKey?: string },
): Promise<void> => {
  const administrators = await activeAdministrators(transaction);
  for (const administrator of administrators) {
    await recordNotification(transaction, {
      accountId: administrator.id,
      category: 'subscription_payment',
      type: 'payment_submitted',
      // A Regularization (booking ADR-0015) is a receipt of its own.
      businessEventKey:
        input.businessEventKey ?? paymentSubmittedKey(input.paymentId),
      title: 'Comprobante por revisar',
      message: 'Tienes un comprobante de pago pendiente de revisión.',
      destination: { type: 'payment', id: input.paymentId },
      occurredAt: input.now,
    });
  }
};
