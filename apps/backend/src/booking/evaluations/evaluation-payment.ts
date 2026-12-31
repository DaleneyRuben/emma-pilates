import type { Prisma } from '../../generated/prisma/client';
import {
  EvaluationCancellationCause,
  EvaluationState,
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import type { NotificationRecorder } from '../../notifications/prisma-notification-store';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import {
  invoiceColumns,
  type InvoiceData,
} from '../payments/invoice-data/invoice-data';
import { EvaluationRuleError } from './evaluation-errors';
import {
  cancelEvaluationRow,
  rejectPaymentOfCancelledEvaluation,
} from './evaluation-payment-decision';
import {
  evaluationBookedNotice,
  evaluationPaymentExpiredNotice,
  type EvaluationPaymentLapse,
} from './evaluation-notifications';
import { releaseSlot } from './evaluation-slot-release';
import { readCancellationWindowMinutes } from '../studio-settings/prisma-studio-settings';
import { isEvaluationBookable } from './evaluation-rules';
import { evaluationHoldExpiresAt } from './evaluation-hold';

type Transaction = Prisma.TransactionClient;

const isUniqueViolation = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  error.code === 'P2002';

export type PaidEvaluationQuote = {
  priceCentavos: number;
  feeCentavos: number;
  planId: string;
  planName: string;
  durationDays: number;
  weeklyClassCap: number | null;
  classAllowance: number;
  startsOn: Date;
};

const evaluationPaymentReason = 'El pago de la evaluación venció';

// A paid Evaluation is a Payment of its own, with no Subscription (ADR-0011).
export const startEvaluationTransfer = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  input: {
    clientId: string;
    slotId: string;
    eligibilityMonth: Date;
    quote: PaidEvaluationQuote;
    /** Audit V09-22: she asks for its invoice as for a Plan's. */
    invoiceData?: InvoiceData | null;
    principal: AuthenticatedPrincipal;
    now: Date;
  },
): Promise<{ paymentId: string; evaluationId: string }> => {
  const pending = await transaction.payment.findFirst({
    where: {
      clientId: input.clientId,
      kind: PaymentKind.EVALUATION,
      state: PaymentState.PENDING,
    },
    select: { id: true },
  });
  if (pending !== null) {
    throw new EvaluationRuleError(
      'evaluation_payment_pending',
      'Ya tienes un pago de evaluación pendiente.',
    );
  }
  let payment: { id: string };
  try {
    payment = await transaction.payment.create({
      data: {
        clientId: input.clientId,
        planId: input.quote.planId,
        planNameSnapshot: input.quote.planName,
        durationDaysSnapshot: input.quote.durationDays,
        weeklyClassCapSnapshot: input.quote.weeklyClassCap,
        classAllowanceSnapshot: input.quote.classAllowance,
        planPriceCentavos: input.quote.priceCentavos,
        creditAppliedCentavos: 0,
        amountDueCentavos: input.quote.priceCentavos,
        startsOn: input.quote.startsOn,
        method: PaymentMethod.TRANSFER,
        kind: PaymentKind.EVALUATION,
        state: PaymentState.PENDING,
        ...invoiceColumns(input.invoiceData),
        submittedByAccountId: input.principal.accountId,
        submittedAt: input.now,
        createdAt: input.now,
      },
      select: { id: true },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    throw new EvaluationRuleError(
      'evaluation_payment_pending',
      'Ya tienes un pago de evaluación pendiente.',
    );
  }
  // Another Client took the slot in the meantime: the one-live-per-slot
  // index answers, not a 500.
  const evaluation = await transaction.evaluation
    .create({
      data: {
        clientId: input.clientId,
        evaluationSlotId: input.slotId,
        eligibilityMonth: input.eligibilityMonth,
        paymentId: payment.id,
        createdByAccountId: input.principal.accountId,
        createdAt: input.now,
      },
      select: {
        id: true,
        client: { select: { name: true } },
        slot: {
          select: {
            startsAt: true,
            nutritionist: { select: { account: { select: { id: true } } } },
          },
        },
      },
    })
    .catch((error: unknown) => {
      if (!isUniqueViolation(error)) throw error;
      throw new EvaluationRuleError(
        'evaluation_slot_unavailable',
        'The Evaluation slot is no longer available',
      );
    });
  // She hears of a paid one like an included one (audit V07-11).
  const { account } = evaluation.slot.nutritionist;
  if (account !== null) {
    await recordNotification(
      transaction,
      evaluationBookedNotice({
        accountId: account.id,
        evaluationId: evaluation.id,
        clientName: evaluation.client.name,
        startsAt: evaluation.slot.startsAt,
        occurredAt: input.now,
      }),
    );
  }
  return { paymentId: payment.id, evaluationId: evaluation.id };
};

export const evaluationTransferHoldUntil = (submittedAt: Date): Date =>
  evaluationHoldExpiresAt(submittedAt);

export const releaseExpiredEvaluationHolds = async (
  transaction: Transaction,
  recordNotification: NotificationRecorder,
  now: Date,
): Promise<number> => {
  const tell = async (
    row: { id: string; client: { account: { id: string } | null } },
    why: EvaluationPaymentLapse,
  ) => {
    if (row.client.account === null) return;
    await recordNotification(
      transaction,
      evaluationPaymentExpiredNotice({
        accountId: row.client.account.id,
        evaluationId: row.id,
        why,
        occurredAt: now,
      }),
    );
  };
  const due = await transaction.evaluation.findMany({
    where: {
      state: EvaluationState.BOOKED,
      slot: { startsAt: { gt: now } },
      payment: {
        kind: PaymentKind.EVALUATION,
        state: PaymentState.PENDING,
        submittedAt: { lte: new Date(now.getTime() - 24 * 60 * 60 * 1_000) },
      },
    },
    select: {
      id: true,
      paymentId: true,
      state: true,
      evaluationSlotId: true,
      client: { select: { account: { select: { id: true } } } },
      payment: { select: { receiptImageAssetId: true } },
    },
  });
  for (const row of due) {
    if (row.state === EvaluationState.BOOKED) {
      await transaction.evaluation.update({
        where: { id: row.id },
        data: {
          state: 'CANCELLED',
          cancelledAt: now,
          cancellationCause: 'PAYMENT_EXPIRED',
        },
      });
      await releaseSlot(transaction, row.evaluationSlotId, now);
    }
    await rejectPaymentOfCancelledEvaluation(transaction, {
      evaluationId: row.id,
      now,
      actor: null,
      reason: evaluationPaymentReason,
    });
    await tell(
      row,
      row.payment?.receiptImageAssetId == null
        ? 'receipt_missing'
        : 'not_reviewed',
    );
  }
  // Board C13h: a rejected receipt keeps the slot for a day, and never past
  // the time the slot can still be booked, while she sends another one.
  const rejected = await transaction.evaluation.findMany({
    where: {
      state: EvaluationState.BOOKED,
      // She came: it took place, whatever its payment (audit V07-03).
      attendedAt: null,
      payment: {
        kind: PaymentKind.EVALUATION,
        state: PaymentState.REJECTED,
      },
    },
    select: {
      id: true,
      evaluationSlotId: true,
      slot: { select: { startsAt: true } },
      payment: { select: { decidedAt: true } },
      client: { select: { account: { select: { id: true } } } },
    },
  });
  const dayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1_000);
  const windowMinutes = await readCancellationWindowMinutes(transaction);
  const lapsed = rejected.filter(
    (row) =>
      !isEvaluationBookable(row.slot.startsAt, now, windowMinutes) ||
      (row.payment?.decidedAt != null && row.payment.decidedAt <= dayAgo),
  );
  let released = 0;
  for (const row of lapsed) {
    // A receipt sent since the read moved it to a pending Payment: keep it.
    const still = await transaction.evaluation.count({
      where: {
        id: row.id,
        state: EvaluationState.BOOKED,
        payment: { state: PaymentState.REJECTED },
      },
    });
    if (still === 0) continue;
    await cancelEvaluationRow(transaction, {
      evaluation: row,
      now,
      accountId: null,
      cause: EvaluationCancellationCause.PAYMENT_EXPIRED,
    });
    await tell(row, 'receipt_rejected');
    released += 1;
  }
  return due.length + released;
};
