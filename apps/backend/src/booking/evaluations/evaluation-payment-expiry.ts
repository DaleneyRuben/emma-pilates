import type { Prisma, PrismaClient } from '../../generated/prisma/client';
import {
  EvaluationState,
  PaymentKind,
  PaymentState,
} from '../../generated/prisma/client';
import { runInStoreReviewScope } from '../../database/store-review-scope';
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

type Expiring = { startsAt: Date | undefined; expiresAt: Date };

// One whose Evaluation starts first never lapses.
const isAboutToLapse = (
  { startsAt, expiresAt }: Expiring,
  now: Date,
): boolean =>
  startsAt !== undefined &&
  startsAt > expiresAt &&
  expiringNoticeDue(expiresAt, now);

/**
 * A receipt that comes when its payment is already about to lapse is told
 * once, as that; false when the usual «Comprobante por revisar» is due.
 */
export const notifyLateReceipt = async (
  transaction: Prisma.TransactionClient,
  recordNotification: NotificationRecorder,
  input: { paymentId: string; now: Date },
): Promise<boolean> => {
  const payment = await transaction.payment.findUniqueOrThrow({
    where: { id: input.paymentId },
    select: {
      submittedAt: true,
      evaluation: { select: { slot: { select: { startsAt: true } } } },
    },
  });
  const expiresAt = evaluationHoldExpiresAt(payment.submittedAt);
  const startsAt = payment.evaluation?.slot.startsAt;
  if (!isAboutToLapse({ startsAt, expiresAt }, input.now)) return false;
  await notifyPaymentExpiring(transaction, recordNotification, {
    ...input,
    expires: expiryWords(expiresAt, input.now),
  });
  return true;
};

/**
 * The real studio's alone, whoever runs it (ADR-0114): its reader is the
 * Administrator, and the store-review side has none.
 */
export const createExpiringEvaluationPaymentsJob = (
  prisma: PrismaClient,
  now: () => Date,
  recordNotification: NotificationRecorder,
) => ({
  execute: (): Promise<{ sent: number }> =>
    runInStoreReviewScope('real', async () => {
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
        .filter((row) => isAboutToLapse(row, instant));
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
    }),
});
