import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import {
  invoiceNameMaxLength,
  invoiceTaxIdMaxLength,
  normalizeInvoiceData,
  type InvoiceData,
} from './invoice-data';

export class InvoiceDataDto {
  @ApiProperty({
    description: 'NIT or CI: digits, capital letters, and hyphens',
    minLength: 1,
    maxLength: invoiceTaxIdMaxLength,
  })
  taxId!: string;

  @ApiProperty({
    description: 'Name or business name for the invoice',
    minLength: 1,
    maxLength: invoiceNameMaxLength,
  })
  name!: string;
}

export class LastInvoiceDataDto {
  @ApiProperty({
    type: InvoiceDataDto,
    nullable: true,
    description:
      "The Invoice Data of the Client's latest sale that carried any, to prefill the next one",
  })
  invoiceData!: InvoiceDataDto | null;
}

export class ClientInvoiceDataDto extends LastInvoiceDataDto {
  @ApiPropertyOptional({
    type: InvoiceDataDto,
    nullable: true,
    description:
      'Follow-up 294: the Invoice Data she saved once, null when none. Older builds ignore it.',
  })
  savedInvoiceData?: InvoiceDataDto | null;

  @ApiPropertyOptional({
    description:
      '«Pedir factura en cada pago»: her payments ask for the invoice by default',
  })
  invoiceEveryPayment?: boolean;
}

export class SaveInvoiceDataDto {
  @ApiProperty({
    type: InvoiceDataDto,
    nullable: true,
    description: 'null clears the saved Invoice Data',
  })
  invoiceData!: InvoiceDataDto | null;

  @ApiProperty({ description: 'Needs Invoice Data when true' })
  invoiceEveryPayment!: boolean;
}

export class SavedInvoiceDataDto {
  @ApiProperty({ type: InvoiceDataDto, nullable: true })
  savedInvoiceData!: InvoiceDataDto | null;

  @ApiProperty()
  invoiceEveryPayment!: boolean;
}

export class InvoiceIssuedMarkDto {
  @ApiProperty({ format: 'date-time' })
  issuedAt!: Date;

  @ApiProperty({
    description:
      'The Staff Member who uploaded the invoice, or marked it before FIX-044',
  })
  issuedByName!: string;
}

/**
 * A sale's optional Invoice Data: absent or null is «Sin factura»; anything
 * present must hold a valid NIT or CI and a name, normalized here.
 */
export const invoiceDataField = z
  .unknown()
  .optional()
  .transform((value, context): InvoiceData | null => {
    const normalized = normalizeInvoiceData(value);
    if (normalized === 'invalid') {
      context.addIssue({ code: 'custom', message: 'Invalid Invoice Data' });
      return z.NEVER;
    }
    return normalized;
  });
