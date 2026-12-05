import type { Prisma } from '../../../generated/prisma/client';

// Booking ADR-0015 (follow-up 331, S3–S5): what Staff see of an Observation.
// The latest one is shown until a regularization ends it; one ended by a void
// stays as the sale's «Motivo». `paused` is true only while it is live.

const staffName = {
  select: { staffMember: { select: { name: true } } },
} as const;

const receiptAssetSelect = {
  id: true,
  deletedAt: true,
  declaredMediaType: true,
  verifiedMediaType: true,
} as const;

export const observationSelect = {
  observations: {
    where: { OR: [{ endCause: null }, { endCause: 'voided' }] },
    orderBy: [{ observedAt: 'desc' }, { id: 'desc' }],
    take: 1,
    select: {
      observedAt: true,
      reason: true,
      endedAt: true,
      observedByAccount: staffName,
      regularizations: {
        where: { state: 'pending' },
        take: 1,
        select: {
          submittedAt: true,
          receiptImageAsset: { select: receiptAssetSelect },
        },
      },
    },
  },
} satisfies Prisma.PaymentSelect;

type ObservationRow = Prisma.PaymentGetPayload<{
  select: typeof observationSelect;
}>;

type ReceiptAssetRow =
  ObservationRow['observations'][number]['regularizations'][number]['receiptImageAsset'];

export type ObservationFields = {
  observedAt?: Date;
  observedByName?: string;
  observeReason?: string;
  paused: boolean;
  regularizationPending: boolean;
};

export const observationFieldsOf = (row: ObservationRow): ObservationFields => {
  const observation = row.observations[0];
  if (observation === undefined) {
    return { paused: false, regularizationPending: false };
  }
  return {
    observedAt: observation.observedAt,
    observedByName: observation.observedByAccount.staffMember?.name ?? '',
    observeReason: observation.reason,
    paused: observation.endedAt === null,
    regularizationPending: observation.regularizations.length > 0,
  };
};

/** The receipt of the Regularization waiting for review, if there is one. */
export const pendingRegularizationReceipt = (
  row: ObservationRow,
): ReceiptAssetRow | null =>
  row.observations[0]?.regularizations[0]?.receiptImageAsset ?? null;

/**
 * When the Regularization waiting for review was sent: the review shows it
 * instead of the first receipt's time, as «Por revisar» does.
 */
export const pendingRegularizationSentAt = (
  row: ObservationRow,
): { submittedAt: Date } | Record<string, never> => {
  const submittedAt = row.observations[0]?.regularizations[0]?.submittedAt;
  return submittedAt === undefined ? {} : { submittedAt };
};
