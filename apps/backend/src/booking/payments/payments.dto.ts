import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import type { InvoiceData } from './invoice-data/invoice-data';
import {
  InvoiceDataDto,
  invoiceDataField,
} from './invoice-data/invoice-data.dto';

const uuid = z.uuid();

const civilDate = z.iso.date();

/** What a screen showed; optional, since builds before 1.7.0 send none. */
export const expectedAmountField = z.int().nonnegative().optional();

export const expectedAmountDoc = {
  type: 'integer',
  minimum: 0,
  description:
    'The amount the screen showed. When it no longer holds nothing is created and the answer is 409 price_changed, with amountDueCentavos, listPriceCentavos and reason (founder_places_gone, founder_gap or price_updated). Omitted means no check, as older builds do.',
} as const;

export const expectedAmountOf = (parsed: {
  expectedAmountCentavos?: number;
}): { expectedAmountCentavos?: number } =>
  parsed.expectedAmountCentavos === undefined
    ? {}
    : { expectedAmountCentavos: parsed.expectedAmountCentavos };

export class CreatePurchaseIntentDto {
  @ApiProperty({ format: 'uuid' })
  planId!: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'Chosen Start Date (booking ADR-0005). Omitted means today, or the Opening Date while it is ahead, where an earlier day is moved too (booking ADR-0018), or the day after the current Plan ends while it still has classes; then any day through 28 days after that end may be chosen (booking ADR-0013). Older builds omit it.',
  })
  startsOn?: string;

  @ApiPropertyOptional(expectedAmountDoc)
  expectedAmountCentavos?: number;
}

export const parseCreatePurchaseIntent = (
  value: unknown,
): CreatePurchaseIntentDto | null => {
  const result = z
    .strictObject({
      planId: uuid,
      startsOn: civilDate.optional(),
      expectedAmountCentavos: expectedAmountField,
    })
    .safeParse(value);
  return result.success ? result.data : null;
};

export class AttachReceiptDto {
  @ApiProperty({ format: 'uuid' })
  imageAssetId!: string;
}

export const parseAttachReceipt = (value: unknown): AttachReceiptDto | null => {
  const result = z.strictObject({ imageAssetId: uuid }).safeParse(value);
  return result.success ? result.data : null;
};

export class SubmitTransferDto {
  @ApiPropertyOptional({
    type: InvoiceDataDto,
    nullable: true,
    description:
      'PAY-007: the NIT or CI and name for the invoice; absent or null is «Sin factura»',
  })
  invoiceData?: InvoiceDataDto | null;
}

// Releases before PAY-007 send no body at all.
export const parseSubmitTransfer = (
  value: unknown,
): { invoiceData: InvoiceData | null } | null => {
  const result = z
    .strictObject({ invoiceData: invoiceDataField })
    .safeParse(value ?? {});
  return result.success ? result.data : null;
};

export class PurchaseIntentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'uuid' })
  planId!: string;

  @ApiProperty()
  planName!: string;

  @ApiProperty({ enum: [30, 60, 90] })
  durationDays!: number;

  @ApiProperty({
    enum: [1, 2, 3],
    deprecated: true,
    description: 'durationDays / 30, for builds that still read months',
  })
  durationMonths!: number;

  @ApiProperty({ minimum: 1 })
  classAllowance!: number;

  @ApiProperty({ minimum: 1, description: 'Money Amount in BOB centavos' })
  planPriceCentavos!: number;

  @ApiProperty({
    minimum: 0,
    deprecated: true,
    description:
      'Deprecated (PAY-005): Credit was retired; always 0, kept for store builds',
  })
  creditReservedCentavos!: number;

  @ApiProperty({
    minimum: 0,
    description: 'Amount to transfer in BOB centavos',
  })
  amountDueCentavos!: number;

  @ApiProperty({ enum: ['open', 'submitted', 'expired'] })
  state!: 'open' | 'submitted' | 'expired';

  @ApiProperty()
  receiptAttached!: boolean;

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ format: 'date-time' })
  expiresAt!: Date;

  @ApiPropertyOptional({
    format: 'date',
    description: 'Chosen Start Date. Absent on responses older builds ignore.',
  })
  startsOn?: string;
}

export class PaymentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({
    type: String,
    format: 'uuid',
    nullable: true,
    description:
      'The Purchase Intent this receipt was sent for; null for a sale at the desk. Absent from an API older than 1.7.0.',
  })
  purchaseIntentId?: string | null;

  @ApiProperty({
    enum: ['transfer', 'cash', 'credit_only', 'courtesy'],
    description: '`courtesy` is a Bs 0 Courtesy Access grant (REL-011).',
  })
  method!: 'transfer' | 'cash' | 'credit_only' | 'courtesy';

  @ApiProperty({ enum: ['pending', 'confirmed', 'rejected', 'voided'] })
  state!: 'pending' | 'confirmed' | 'rejected' | 'voided';

  @ApiProperty({ format: 'uuid' })
  planId!: string;

  @ApiProperty()
  planName!: string;

  @ApiProperty({ enum: [30, 60, 90] })
  durationDays!: number;

  @ApiProperty({
    enum: [1, 2, 3],
    deprecated: true,
    description: 'durationDays / 30, for builds that still read months',
  })
  durationMonths!: number;

  @ApiProperty({ minimum: 1 })
  classAllowance!: number;

  @ApiProperty({ minimum: 1 })
  planPriceCentavos!: number;

  @ApiProperty({
    minimum: 0,
    deprecated: true,
    description:
      'Deprecated (PAY-005): Credit was retired; 0 on every Payment made since, kept for store builds',
  })
  creditAppliedCentavos!: number;

  @ApiProperty({ minimum: 0 })
  amountDueCentavos!: number;

  @ApiPropertyOptional({
    format: 'date',
    description: 'Chosen Start Date. Absent on responses older builds ignore.',
  })
  startsOn?: string;

  @ApiProperty({ format: 'date-time' })
  submittedAt!: Date;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  decidedAt!: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  rejectionReason!: string | null;

  @ApiPropertyOptional({ type: String, format: 'uuid', nullable: true })
  subscriptionId!: string | null;

  @ApiPropertyOptional({
    type: InvoiceDataDto,
    nullable: true,
    description:
      'FIX-044: the NIT or CI and name she asked the invoice for; null is «Sin factura». Follow-up 294: another receipt keeps it.',
  })
  invoiceData!: InvoiceDataDto | null;
}

export class CreditActivityDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({
    enum: [
      'referral_award',
      'payment_reservation',
      'payment_spend',
      'payment_release',
    ],
  })
  kind!:
    | 'referral_award'
    | 'payment_reservation'
    | 'payment_spend'
    | 'payment_release';

  @ApiProperty({ minimum: 1 })
  amountCentavos!: number;

  @ApiProperty({ format: 'date-time' })
  occurredAt!: Date;
}

// Deprecated with its endpoint (PAY-005): every value reads as zero or empty.
export class CreditDto {
  @ApiProperty({ minimum: 0, deprecated: true, description: 'Always 0' })
  availableCentavos!: number;

  @ApiProperty({ minimum: 0, deprecated: true, description: 'Always 0' })
  reservedCentavos!: number;

  @ApiProperty({
    type: CreditActivityDto,
    isArray: true,
    deprecated: true,
    description: 'Always empty',
  })
  activity!: CreditActivityDto[];
}

export class ReferredClientDto {
  @ApiProperty({ format: 'uuid' })
  referredClientId!: string;

  @ApiProperty({ description: 'First name and surname initial' })
  referredName!: string;

  @ApiProperty({
    enum: ['pending', 'awarded'],
    deprecated: true,
    description: `${'Deprecated (PAY-005): Credit was retired'}; a Referral made since stays pending`,
  })
  state!: 'pending' | 'awarded';

  @ApiProperty({
    enum: ['registered', 'class_booked', 'bought'],
    description:
      "BKM-014: the invitation's status. Older releases ignore it and read state.",
  })
  invitationStatus!: 'registered' | 'class_booked' | 'bought';

  @ApiProperty({
    description:
      "Walkthrough n.º 22: a Guest Pass was opened for her, or it waits for the first day of the host's Plan, or she bought her first Plan, with a free class or without; false when the invitation gives none.",
  })
  freeClass!: boolean;

  @ApiPropertyOptional({
    enum: ['none', 'owed', 'granted'],
    description:
      'The class the host wins with the first Plan of this friend: granted is on her Plan, owed waits for her next one (or up to an hour), none is not won yet (1.7.0).',
  })
  inviteReward?: 'none' | 'owed' | 'granted';

  @ApiProperty({ format: 'date-time' })
  createdAt!: Date;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    nullable: true,
    deprecated: true,
  })
  awardedAt!: Date | null;

  @ApiPropertyOptional({ type: Number, nullable: true, deprecated: true })
  awardCentavos!: number | null;
}

export class ReferralsDto {
  @ApiProperty()
  referralCode!: string;

  @ApiProperty({
    description:
      'Whether her code gives a friend a Guest Pass now: only while she has a paid Plan, in force or yet to start (not a Courtesy Access nor her own Guest Pass); before its first day the pass waits. A friend who verifies her email while it is false gets no pass.',
  })
  codeActive!: boolean;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'How many free classes she may give this calendar month (La Paz), as Studio Settings say today (1.7.0). She may share her code with as many friends as she wants. Read it only while codeActive is true.',
  })
  monthlyInviteLimit?: number;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'How many free classes she gave this month: a friend with a Guest Pass or whose class still waits. A friend who bought first got none. It can be above monthlyInviteLimit after the studio lowers it (1.7.0).',
  })
  monthlyFreeClassesGiven?: number;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'How many of them are left, never below 0. At 0 a friend who registers with her code today gets no free class (1.7.0).',
  })
  monthlyInvitesLeft?: number;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    description:
      'The first day of the next month, when she may give a free class again. Only when monthlyInvitesLeft is 0 (1.7.0).',
  })
  nextInviteOn?: string;

  @ApiProperty({ type: ReferredClientDto, isArray: true })
  referrals!: ReferredClientDto[];
}

export class RejectPaymentDto {
  @ApiProperty({ minLength: 1, maxLength: 300 })
  reason!: string;
}

export const parseRejectPayment = (value: unknown): RejectPaymentDto | null => {
  const result = z
    .strictObject({ reason: z.string().trim().min(1).max(300) })
    .safeParse(value);
  return result.success ? result.data : null;
};

export class UnreachedClientDto {
  @ApiProperty({ format: 'uuid' })
  clientId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'As written in her profile; it may be incomplete.',
  })
  phone!: string | null;

  @ApiProperty({ type: ClientPhotoDto, nullable: true })
  photo!: ClientPhotoDto | null;

  @ApiProperty({
    description:
      'Whether the class came from a Guest Pass, so it returns to the pass and not to a Plan.',
  })
  guest!: boolean;
}

export class SessionCancellationDto {
  @ApiProperty({ minimum: 0 })
  affectedBookings!: number;

  @ApiProperty({
    type: UnreachedClientDto,
    isArray: true,
    description:
      'The refunded Clients whose phone cannot receive the push notice: notices off, never signed in, or signed out. The notice still waits for them in the app.',
  })
  unreachedClients!: UnreachedClientDto[];
}

export class TransferInstructionsDto {
  @ApiProperty({
    deprecated: true,
    description:
      'Always empty since PAY-003: the QR image is the only transfer instruction. Removed once no supported mobile release reads it.',
  })
  beneficiaryName!: string;

  @ApiProperty({
    deprecated: true,
    description:
      'Always empty since PAY-003: the QR image is the only transfer instruction. Removed once no supported mobile release reads it.',
  })
  bankName!: string;

  @ApiProperty({
    deprecated: true,
    description:
      'Always empty since PAY-003: the QR image is the only transfer instruction. Removed once no supported mobile release reads it.',
  })
  accountNumber!: string;

  @ApiProperty({ description: 'Backend route serving the studio QR image' })
  qrImageUrl!: string;
}
