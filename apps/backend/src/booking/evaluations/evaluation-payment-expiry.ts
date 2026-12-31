import type { PrismaClient } from '../../generated/prisma/client';
import {
  EvaluationState,
  PaymentKind,
  PaymentState,
} from '../../generated/prisma/client';
import { retrySerializable } from '../../database/retry-serializable';
import { sweepEach } from '../../jobs/sweep-each';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import { notifyPaymentExpiring } from '../payments/payment-submitted-notice';
import {
  expiringNoticeDue,
  expiryWords,
} from './evaluation-payment-expiry-time';
import {
  evaluationHoldExpiresAt,
  evaluationHoldMilliseconds,
} from './evaluation-rules';

const pendingWithReceipt = {
  kind: PaymentKind.EVALUATION,
  state: PaymentState.PENDING,
  receiptImageAssetId: { not: null },
} as const;

export const createExpiringEvaluationPaymentsJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: async (): Promise<{ sent: number }> => {
    const instant = now();
    const rows = await prisma.payment.findMany({
      where: {
        ...pendingWithReceipt,
        submittedAt: {
          gt: new Date(instant.getTime() - evaluationHoldMilliseconds),
        },
        evaluation: { state: EvaluationState.BOOKED },
      },
      select: {
        id: true,
        submittedAt: true,
        evaluation: { select: { slot: { select: { startsAt: true } } } },
      },
      orderBy: { submittedAt: 'asc' },
    });
    const due = rows
      .map((row) => ({
        id: row.id,
        startsAt: row.evaluation?.slot.startsAt,
        expiresAt: evaluationHoldExpiresAt(row.submittedAt),
      }))
      // One whose Evaluation starts first never lapses.
      .filter(
        ({ startsAt, expiresAt }) =>
          startsAt !== undefined &&
          startsAt > expiresAt &&
          expiringNoticeDue(expiresAt, instant),
      );
    let sent = 0;
    await sweepEach(
      'expiring_evaluation_payments',
      due,
      (row) => row.id,
      async ({ id, expiresAt }) => {
        sent += await retrySerializable(() =>
          prisma.$transaction(
            async (transaction) => {
              // Decided, or told already, since the read.
              const live = await transaction.payment.count({
                where: { id, ...pendingWithReceipt },
              });
              return live === 0
                ? 0
                : notifyPaymentExpiring(transaction, recordNotification, {
                    paymentId: id,
                    expires: expiryWords(expiresAt, instant),
                    now: instant,
                  });
            },
            { isolationLevel: 'Serializable' },
          ),
        );
      },
    );
    return { sent };
  },
});
