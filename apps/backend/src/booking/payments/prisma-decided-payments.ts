import type { PrismaClient } from '../../generated/prisma/client';
import {
  PaymentKind,
  PaymentMethod,
  PaymentState,
} from '../../generated/prisma/client';
import {
  encodeNotificationCursor,
  type NotificationCursor,
} from '../../notifications/notification-cursor';
import {
  clientNameAndPhoto,
  clientNameSelect,
} from '../client/client-photo-of';
import type { ClientPhotoRef } from '../client/client-photo-of';
import {
  observationFieldsOf,
  observationSelect,
} from './observation/observation-read';
import { saleLabel } from './payment-label';

const staffName = {
  select: { staffMember: { select: { name: true } } },
} as const;

// Who decided a transfer and, once a confirmed sale is voided, who voided it
// (follow-up 329). Shared by «Revisados» and the read-only review.
export const decisionSelect = {
  decidedAt: true,
  decidedByAccount: staffName,
  voidedAt: true,
  voidedByAccount: staffName,
  voidReason: true,
} as const;

type DecisionRow = {
  decidedAt: Date | null;
  decidedByAccount: { staffMember: { name: string } | null } | null;
  voidedAt: Date | null;
  voidedByAccount: { staffMember: { name: string } | null } | null;
  voidReason: string | null;
};

export type DecisionNames = {
  decidedByName?: string;
  voidedAt?: Date;
  voidedByName?: string;
  voidReason?: string;
};

export const decisionNames = (row: DecisionRow): DecisionNames => ({
  ...(row.decidedByAccount === null
    ? {}
    : { decidedByName: row.decidedByAccount.staffMember?.name ?? '' }),
  ...(row.voidedAt === null ? {} : { voidedAt: row.voidedAt }),
  ...(row.voidedByAccount === null
    ? {}
    : { voidedByName: row.voidedByAccount.staffMember?.name ?? '' }),
  ...(row.voidReason === null ? {} : { voidReason: row.voidReason }),
});

// «Revisados» names who decided; the void's reason is only on the review.
const decisionNamesOnList = (row: DecisionRow): DecisionNames => {
  const names = decisionNames(row);
  delete names.voidReason;
  return names;
};

export type DecidedPaymentOutcome = 'approved' | 'rejected' | 'voided';

export type DecidedPaymentSummary = {
  id: string;
  clientName: string;
  clientPhoto: ClientPhotoRef;
  planName: string;
  kind: 'plan' | 'evaluation';
  amountDueCentavos: number;
  outcome: DecidedPaymentOutcome;
  decidedAt: Date;
  decidedByName: string;
  voidedAt?: Date;
  voidedByName?: string;
  /** Booking ADR-0015: who observed it and when, and whether it is on hold. */
  observedAt?: Date;
  observedByName?: string;
  paused?: boolean;
  /** AFT-042: her new receipt arrived and waits in «Por confirmar». */
  regularizationPending?: boolean;
};

export type DecidedPaymentPage = {
  items: DecidedPaymentSummary[];
  /** Pass back as `cursor` for the next page; null on the last one. */
  nextCursor: string | null;
};

/** `after` is the last row of the previous page (its decision time and id). */
export type DecidedPageQuery = {
  after: NotificationCursor | null;
  limit: number;
};

const outcomes: Partial<Record<PaymentState, DecidedPaymentOutcome>> = {
  [PaymentState.CONFIRMED]: 'approved',
  [PaymentState.REJECTED]: 'rejected',
  [PaymentState.VOIDED]: 'voided',
};

// Follow-up 329 «Revisados»: every transfer the studio has decided, newest
// decision first, a page at a time. A confirmed transfer voided later stays,
// marked voided. Cash sales were never reviewed, so they are not listed.
export const listDecidedTransfers = async (
  prisma: PrismaClient,
  page: DecidedPageQuery,
): Promise<DecidedPaymentPage> => {
  const after = page.after;
  const rows = await prisma.payment.findMany({
    where: {
      method: PaymentMethod.TRANSFER,
      state: {
        in: [
          PaymentState.CONFIRMED,
          PaymentState.REJECTED,
          PaymentState.VOIDED,
        ],
      },
      decidedAt: { not: null },
      ...(after === null
        ? {}
        : {
            OR: [
              { decidedAt: { lt: after.createdAt } },
              { decidedAt: after.createdAt, id: { lt: after.id } },
            ],
          }),
    },
    orderBy: [{ decidedAt: 'desc' }, { id: 'desc' }],
    take: page.limit + 1,
    select: {
      id: true,
      kind: true,
      state: true,
      planNameSnapshot: true,
      amountDueCentavos: true,
      client: clientNameSelect,
      ...decisionSelect,
      ...observationSelect,
    },
  });
  const shown = rows.slice(0, page.limit);
  const last = shown.at(-1);
  return {
    items: shown.map((row) => {
      const kind = row.kind === PaymentKind.EVALUATION ? 'evaluation' : 'plan';
      const { observedAt, observedByName, paused, regularizationPending } =
        observationFieldsOf(row);
      return {
        id: row.id,
        ...clientNameAndPhoto(row.client),
        planName: saleLabel({ kind, planNameSnapshot: row.planNameSnapshot }),
        kind,
        amountDueCentavos: row.amountDueCentavos,
        outcome: outcomes[row.state] ?? 'approved',
        decidedAt: row.decidedAt ?? new Date(0),
        decidedByName: '',
        ...decisionNamesOnList(row),
        ...(observedAt === undefined
          ? {}
          : { observedAt, observedByName, paused, regularizationPending }),
      };
    }),
    nextCursor:
      rows.length > page.limit && last?.decidedAt != null
        ? encodeNotificationCursor({ createdAt: last.decidedAt, id: last.id })
        : null,
  };
};
