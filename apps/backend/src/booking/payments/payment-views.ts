import type { ObservationFields } from './observation/observation-read';
import type { ClientPhotoRef } from '../client/client-photo-of';
import {
  PaymentMethod,
  PaymentState,
  PurchaseIntentState,
  type Prisma,
} from '../../generated/prisma/client';
import { deprecatedDurationMonths } from '../catalog/plan-validity';
import { saleLabel } from './payment-label';

// The read models the payment commands return, and the selects and
// mappers that build them from Payment and Purchase Intent rows.
export type PurchaseIntentView = {
  id: string;
  planId: string;
  planName: string;
  durationDays: number;
  durationMonths: number;
  classAllowance: number;
  planPriceCentavos: number;
  creditReservedCentavos: number;
  discountCentavos: number;
  discountReason: string | null;
  amountDueCentavos: number;
  state: 'open' | 'submitted' | 'expired';
  receiptAttached: boolean;
  createdAt: Date;
  expiresAt: Date;
  startsOn: string;
};

export type PaymentView = {
  id: string;
  /** The purchase she sent this receipt for; null for a sale at the desk. */
  purchaseIntentId: string | null;
  method: 'transfer' | 'cash' | 'credit_only' | 'courtesy';
  state: 'pending' | 'confirmed' | 'rejected' | 'voided';
  planId: string;
  planName: string;
  durationDays: number;
  durationMonths: number;
  classAllowance: number;
  planPriceCentavos: number;
  creditAppliedCentavos: number;
  discountCentavos: number;
  discountReason: string | null;
  amountDueCentavos: number;
  startsOn: string;
  submittedAt: Date;
  decidedAt: Date | null;
  rejectionReason: string | null;
  subscriptionId: string | null;
  /** Follow-up 294 §3: «Subir otro comprobante» keeps this choice. */
  invoiceData: { taxId: string; name: string } | null;
};

export type CreditActivityEntry = {
  id: string;
  kind:
    | 'referral_award'
    | 'payment_reservation'
    | 'payment_spend'
    | 'payment_release';
  amountCentavos: number;
  occurredAt: Date;
};

export type InvitationStatus = 'registered' | 'class_booked' | 'bought';

export type ReferralsView = {
  referralCode: string;
  /** Whether her code opens a Guest Pass today (walkthrough n.º 22). */
  codeActive: boolean;
  /** The free classes she may give this month, gave, and has left. */
  monthlyInviteLimit: number;
  monthlyFreeClassesGiven: number;
  monthlyInvitesLeft: number;
  /** With none left: the civil day she may give one again. */
  nextInviteOn?: string;
  referrals: {
    referredClientId: string;
    referredName: string;
    state: 'pending' | 'awarded';
    invitationStatus: InvitationStatus;
    /** She has a free class, or bought: false when the code gave her none. */
    freeClass: boolean;
    /** The class the host wins with her first Plan. */
    inviteReward: 'none' | 'owed' | 'granted';
    createdAt: Date;
    awardedAt: Date | null;
    awardCentavos: number | null;
  }[];
};

export type PendingPaymentSummary = {
  id: string;
  clientName: string;
  clientPhoto: ClientPhotoRef;
  planName: string;
  /** Walkthrough n.º 65: what is sold, and when an Evaluation is. */
  kind: 'plan' | 'evaluation';
  evaluationStartsAt?: Date;
  amountDueCentavos: number;
  submittedAt: Date;
  receiptAvailable: boolean;
  /** Booking ADR-0015: a new receipt for an observed, confirmed sale. */
  regularization?: true;
};

export type PaymentReview = PaymentView & {
  clientName: string;
  /** FIX-052: what was sold, so only a Plan names its start. */
  kind: 'plan' | 'evaluation';
  /** FIX-052: queued after a Plan she still has. */
  nextPlan: boolean;
  /** Walkthrough n.º 65: when the paid Evaluation is. */
  evaluationStartsAt?: Date;
  invoiceData: { taxId: string; name: string } | null;
  clientPhoto: ClientPhotoRef;
  receipt: { imageAssetId: string; mediaType: string } | null;
  /** Follow-up 329: who decided it, and who voided it and when. */
  decidedByName?: string;
  voidedAt?: Date;
  voidedByName?: string;
  /** Follow-up 331 (S5): why it was voided, for Staff only. */
  voidReason?: string;
} & ObservationFields;

const intentStates: Record<PurchaseIntentState, PurchaseIntentView['state']> = {
  [PurchaseIntentState.OPEN]: 'open',
  [PurchaseIntentState.SUBMITTED]: 'submitted',
  [PurchaseIntentState.EXPIRED]: 'expired',
};
export const paymentMethods: Record<PaymentMethod, PaymentView['method']> = {
  [PaymentMethod.TRANSFER]: 'transfer',
  [PaymentMethod.CASH]: 'cash',
  [PaymentMethod.CREDIT_ONLY]: 'credit_only',
  [PaymentMethod.COURTESY]: 'courtesy',
};
const paymentStates: Record<PaymentState, PaymentView['state']> = {
  [PaymentState.PENDING]: 'pending',
  [PaymentState.CONFIRMED]: 'confirmed',
  [PaymentState.REJECTED]: 'rejected',
  [PaymentState.VOIDED]: 'voided',
};

export const intentSelect = {
  id: true,
  clientId: true,
  planId: true,
  planNameSnapshot: true,
  durationDaysSnapshot: true,
  weeklyClassCapSnapshot: true,
  classAllowanceSnapshot: true,
  planPriceCentavos: true,
  creditReservedCentavos: true,
  discountCentavos: true,
  discountReason: true,
  amountDueCentavos: true,
  receiptImageAssetId: true,
  startsOn: true,
  state: true,
  createdAt: true,
  expiresAt: true,
} as const;

export const paymentSelect = {
  id: true,
  clientId: true,
  planId: true,
  purchaseIntentId: true,
  planNameSnapshot: true,
  durationDaysSnapshot: true,
  weeklyClassCapSnapshot: true,
  classAllowanceSnapshot: true,
  planPriceCentavos: true,
  creditAppliedCentavos: true,
  discountCentavos: true,
  discountReason: true,
  amountDueCentavos: true,
  startsOn: true,
  method: true,
  state: true,
  kind: true,
  submittedAt: true,
  decidedAt: true,
  rejectionReason: true,
  invoiceTaxId: true,
  invoiceName: true,
  subscription: { select: { id: true, startsOn: true } },
  plan: { select: { hiddenAt: true } },
} as const;

export type IntentRow = Prisma.PurchaseIntentGetPayload<{
  select: typeof intentSelect;
}>;
export type PaymentRow = Prisma.PaymentGetPayload<{
  select: typeof paymentSelect;
}>;

export const toIntentView = (row: IntentRow): PurchaseIntentView => ({
  id: row.id,
  planId: row.planId,
  planName: row.planNameSnapshot,
  durationDays: row.durationDaysSnapshot,
  durationMonths: deprecatedDurationMonths(row.durationDaysSnapshot),
  classAllowance: row.classAllowanceSnapshot,
  planPriceCentavos: row.planPriceCentavos,
  creditReservedCentavos: row.creditReservedCentavos,
  discountCentavos: row.discountCentavos,
  discountReason: row.discountReason,
  amountDueCentavos: row.amountDueCentavos,
  state: intentStates[row.state],
  receiptAttached: row.receiptImageAssetId !== null,
  createdAt: row.createdAt,
  expiresAt: row.expiresAt,
  startsOn: row.startsOn.toISOString().slice(0, 10),
});

/** A pause may have moved the plan since its sale was confirmed. */
export const planStartOf = (
  row: Pick<PaymentRow, 'state' | 'startsOn' | 'subscription'>,
): Date =>
  row.state === 'CONFIRMED' && row.subscription !== null
    ? row.subscription.startsOn
    : row.startsOn;

export const toPaymentView = (row: PaymentRow): PaymentView => ({
  id: row.id,
  purchaseIntentId: row.purchaseIntentId,
  method: paymentMethods[row.method],
  state: paymentStates[row.state],
  planId: row.planId,
  planName: saleLabel(row),
  durationDays: row.durationDaysSnapshot,
  durationMonths: deprecatedDurationMonths(row.durationDaysSnapshot),
  classAllowance: row.classAllowanceSnapshot,
  planPriceCentavos: row.planPriceCentavos,
  creditAppliedCentavos: row.creditAppliedCentavos,
  discountCentavos: row.discountCentavos,
  discountReason: row.discountReason,
  amountDueCentavos: row.amountDueCentavos,
  startsOn: planStartOf(row).toISOString().slice(0, 10),
  submittedAt: row.submittedAt,
  decidedAt: row.decidedAt,
  rejectionReason: row.rejectionReason,
  subscriptionId: row.subscription?.id ?? null,
  invoiceData:
    row.invoiceTaxId === null || row.invoiceName === null
      ? null
      : { taxId: row.invoiceTaxId, name: row.invoiceName },
});
