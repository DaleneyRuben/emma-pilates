import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { expectedAmountDoc, expectedAmountField } from '../payments.dto';

export class ShowQrDto {
  @ApiProperty({ format: 'uuid' })
  planId!: string;

  @ApiProperty({ format: 'uuid', description: 'Branch of the front desk' })
  branchId!: string;

  @ApiPropertyOptional({
    format: 'date',
    description: 'The Start Date on screen, as in the transfer itself',
  })
  startsOn?: string;

  @ApiPropertyOptional(expectedAmountDoc)
  expectedAmountCentavos?: number;
}

export class QrQuoteDto {
  @ApiProperty({ type: 'integer', description: 'What this QR charges' })
  amountDueCentavos!: number;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'Until when her discounted place counts as taken, 15 minutes after the QR was first shown. Null when the amount depends on no free place.',
  })
  heldUntil!: string | null;
}

export const parseShowQr = (value: unknown): ShowQrDto | null => {
  const result = z
    .strictObject({
      planId: z.uuid(),
      branchId: z.uuid(),
      startsOn: z.iso.date().optional(),
      expectedAmountCentavos: expectedAmountField,
    })
    .safeParse(value);
  return result.success ? result.data : null;
};
