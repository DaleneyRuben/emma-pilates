import type { PrismaClient } from '../../generated/prisma/client';
import {
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';
import {
  evaluationReceiptOf,
  evaluationReceiptSelect,
} from '../evaluations/evaluation-payment-receipt';
import { evaluationSaleSelect, evaluationStartsAtOf } from './evaluation-sale';
import { saleLabel } from './payment-label';
import type { PendingPaymentSummary } from './payment-views';

// S11's queue: every transfer waiting for review, oldest first, with the
// regularizations (follow-up 331 S4).
export const listPendingTransfers = async (
  prisma: PrismaClient,
): Promise<PendingPaymentSummary[]> => {
  const rows = await prisma.payment.findMany({
    where: { state: PaymentState.PENDING, method: PaymentMethod.TRANSFER },
    orderBy: [{ submittedAt: 'asc' }, { id: 'asc' }],
    select: {
      id: true,
      kind: true,
      planNameSnapshot: true,
      amountDueCentavos: true,
      submittedAt: true,
      client: clientNameSelect,
      purchaseIntent: {
        select: { receiptImageAsset: { select: evaluationReceiptSelect } },
      },
      ...evaluationSaleSelect,
    },
  });
  const transfers = rows.map((row): PendingPaymentSummary => {
    const kind = row.kind === PaymentKind.EVALUATION ? 'evaluation' : 'plan';
    return {
      id: row.id,
      ...clientNameAndPhoto(row.client),
      planName: saleLabel({ kind, planNameSnapshot: row.planNameSnapshot }),
      kind,
      ...evaluationStartsAtOf(row),
      amountDueCentavos: row.amountDueCentavos,
      submittedAt: row.submittedAt,
      receiptAvailable:
        evaluationReceiptOf(row.purchaseIntent?.receiptImageAsset) !== null,
    };
  });
  const regularizations = await listPendingRegularizations(prisma);
  return [...transfers, ...regularizations].sort(
    (a, b) =>
      a.submittedAt.getTime() - b.submittedAt.getTime() ||
      a.id.localeCompare(b.id),
  );
};

// Booking ADR-0015: a new receipt for an observed, confirmed Plan sale waits
// in the same queue, tagged «Regularización».
export const pendingRegularizationWhere = {
  state: 'pending',
  observation: { endedAt: null },
} as const;

const listPendingRegularizations = async (
  prisma: PrismaClient,
): Promise<PendingPaymentSummary[]> => {
  const rows = await prisma.paymentRegularization.findMany({
    where: pendingRegularizationWhere,
    select: {
      submittedAt: true,
      receiptImageAsset: { select: evaluationReceiptSelect },
      observation: {
        select: {
          payment: {
            select: {
              id: true,
              planNameSnapshot: true,
              amountDueCentavos: true,
              client: clientNameSelect,
            },
          },
        },
      },
    },
  });
  return rows.map(({ observation: { payment }, ...row }) => ({
    id: payment.id,
    ...clientNameAndPhoto(payment.client),
    planName: saleLabel({
      kind: 'plan',
      planNameSnapshot: payment.planNameSnapshot,
    }),
    kind: 'plan',
    amountDueCentavos: payment.amountDueCentavos,
    submittedAt: row.submittedAt,
    receiptAvailable: evaluationReceiptOf(row.receiptImageAsset) !== null,
    regularization: true,
  }));
};
