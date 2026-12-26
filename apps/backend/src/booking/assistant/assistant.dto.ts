import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { ClassHistoryEntryDto } from '../booking.dto';
import { UpcomingBookingDto } from '../client/client-bookings.controller';
import {
  ClientPhotoDto,
  ClientSubscriptionDto,
  ClientSubscriptionSummaryDto,
  PlanDto,
} from '../client/client-discovery.dto';
import type { InvoiceData } from '../payments/invoice-data/invoice-data';
import {
  InvoiceDataDto,
  invoiceDataField,
} from '../payments/invoice-data/invoice-data.dto';
import {
  expectedAmountDoc,
  expectedAmountField,
  PaymentDto,
} from '../payments/payments.dto';
import type { ClientAccountStatus } from './assistant-clients';

const uuid = z.uuid();

export const clientAccountStatuses = [
  'active',
  'pending',
  'disabled',
] as const satisfies readonly ClientAccountStatus[];

const searchQuerySchema = z.string().trim().min(2).max(100);

export const parseSearchQuery = (value: unknown): string | null => {
  const result = searchQuerySchema.safeParse(value);
  return result.success ? result.data : null;
};

export class AssistantClientDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'Her photo (FIX-041), null while her initials stand in',
  })
  photo!: ClientPhotoDto | null;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  phone!: string | null;

  @ApiProperty({ enum: clientAccountStatuses })
  accountStatus!: ClientAccountStatus;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'In a search: the last paused day while her Plan is paused today, whatever the reason; null otherwise (1.7.0)',
  })
  pausedUntil?: string | null;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'In a search: the day her paid Plan starts while no other is in force; null otherwise (1.7.0)',
  })
  planStartsOn?: string | null;
}

export class AssistantClientBookingDto extends UpcomingBookingDto {
  @ApiProperty({
    description:
      'Whether the signed-in Staff Member may cancel, reschedule, or leave this item',
  })
  actionable!: boolean;
}

export class ClientContactDto {
  @ApiProperty({
    description: 'Whether she has an open Contact Alert (Para contactar)',
  })
  onContactList!: boolean;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When a Staff Member last marked her contacted',
  })
  lastContactedAt!: string | null;

  @ApiProperty({
    description: 'Whether the signed-in Staff Member marked that last contact',
  })
  lastContactedByYou!: boolean;
}

export class ClientPendingPaymentDto {
  @ApiProperty() planName!: string;
  @ApiProperty({ format: 'date-time' }) submittedAt!: Date;
}

export class ClientOverviewDto {
  @ApiProperty({ type: AssistantClientDto })
  client!: AssistantClientDto;

  @ApiProperty({ type: ClientSubscriptionDto })
  subscription!: ClientSubscriptionDto;

  @ApiPropertyOptional({ type: UpcomingBookingDto, nullable: true })
  nextBooking!: UpcomingBookingDto | null;

  @ApiProperty({ type: ClassHistoryEntryDto, isArray: true })
  recentHistory!: ClassHistoryEntryDto[];

  @ApiProperty({
    minimum: 0,
    deprecated: true,
    description: 'Deprecated (PAY-005): Credit was retired; always 0',
  })
  creditAvailableCentavos!: number;

  @ApiPropertyOptional({
    type: ClientContactDto,
    description:
      'Her contact state, only for the Coordinator and the Administrator (BKM-013, ADR-0102)',
  })
  contact?: ClientContactDto;

  @ApiPropertyOptional({
    type: ClientPendingPaymentDto,
    description:
      'A Plan payment waiting for the Administrator (test session, item 3); absent when none. Older builds ignore it.',
  })
  pendingPayment?: ClientPendingPaymentDto;
}

export class PlanQuoteDto extends PlanDto {
  @ApiProperty({
    minimum: 0,
    deprecated: true,
    description: 'Deprecated (PAY-005): Credit was retired; always 0',
  })
  creditAppliedCentavos!: number;

  @ApiProperty({ minimum: 0, description: 'Cash to collect in BOB centavos' })
  amountDueCentavos!: number;
}

export class PlanQuotesDto {
  @ApiProperty({
    minimum: 0,
    deprecated: true,
    description: 'Deprecated (PAY-005): Credit was retired; always 0',
  })
  creditAvailableCentavos!: number;

  @ApiProperty({ type: PlanQuoteDto, isArray: true })
  plans!: PlanQuoteDto[];
}

export class RecordCashPaymentDto {
  @ApiProperty({ format: 'uuid' })
  planId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'Branch where the cash was collected',
  })
  branchId!: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'Chosen Start Date (booking ADR-0005). Omitted means today, or the Opening Date while it is ahead, where an earlier day is moved too (booking ADR-0018), or the day after the current Plan ends while it still has classes; then any day through 28 days after that end may be chosen (booking ADR-0013). Older builds omit it.',
  })
  startsOn?: string;

  @ApiPropertyOptional({
    type: InvoiceDataDto,
    nullable: true,
    description:
      'PAY-007: the NIT or CI and name for the invoice; absent or null is «Sin factura»',
  })
  invoiceData?: InvoiceDataDto | null;

  @ApiPropertyOptional(expectedAmountDoc)
  expectedAmountCentavos?: number;
}

export const parseRecordCashPayment = (
  value: unknown,
): {
  planId: string;
  branchId: string;
  startsOn?: string;
  invoiceData: InvoiceData | null;
  expectedAmountCentavos?: number;
} | null => {
  const result = z
    .strictObject({
      planId: uuid,
      branchId: uuid,
      startsOn: z.iso.date().optional(),
      invoiceData: invoiceDataField,
      expectedAmountCentavos: expectedAmountField,
    })
    .safeParse(value);
  return result.success ? result.data : null;
};

export class RecordFrontDeskTransferDto {
  @ApiProperty({ format: 'uuid' })
  planId!: string;

  @ApiProperty({ format: 'uuid', description: 'Branch of the front desk' })
  branchId!: string;

  @ApiProperty({
    format: 'uuid',
    description: 'The photographed transfer receipt, already READY',
  })
  imageAssetId!: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'Chosen Start Date (booking ADR-0005). Omitted means today, or the Opening Date while it is ahead, where an earlier day is moved too (booking ADR-0018), or the day after the current Plan ends while it still has classes; then any day through 28 days after that end may be chosen (booking ADR-0013). Older builds omit it.',
  })
  startsOn?: string;

  @ApiPropertyOptional({
    type: InvoiceDataDto,
    nullable: true,
    description:
      'PAY-007 (owner, 2026-11-28): the NIT or CI and name for the invoice; absent or null is «Sin factura», as older builds send it',
  })
  invoiceData?: InvoiceDataDto | null;

  @ApiPropertyOptional(expectedAmountDoc)
  expectedAmountCentavos?: number;
}

export const parseRecordFrontDeskTransfer = (
  value: unknown,
): {
  planId: string;
  branchId: string;
  imageAssetId: string;
  startsOn?: string;
  invoiceData: InvoiceData | null;
  expectedAmountCentavos?: number;
} | null => {
  const result = z
    .strictObject({
      planId: uuid,
      branchId: uuid,
      imageAssetId: uuid,
      startsOn: z.iso.date().optional(),
      invoiceData: invoiceDataField,
      expectedAmountCentavos: expectedAmountField,
    })
    .safeParse(value);
  return result.success ? result.data : null;
};

export class AssistantCashPaymentDto {
  @ApiProperty({ type: PaymentDto })
  payment!: PaymentDto;

  @ApiPropertyOptional({ type: ClientSubscriptionSummaryDto, nullable: true })
  subscription!: ClientSubscriptionSummaryDto | null;
}
