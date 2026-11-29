import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import type { PayoutQr } from './payout-qrs';

export const payoutQrStandings = ['valid', 'expiring', 'expired'] as const;

export class PayoutQrProblemDto {
  @ApiProperty({ format: 'date-time' }) reportedAt!: Date;
  @ApiProperty({
    nullable: true,
    type: String,
    maxLength: 140,
    description:
      'What the Administrator said is wrong; null when she gave no reason',
  })
  reason!: string | null;
}

export class PayoutQrDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'date-time', description: 'When she uploaded it' })
  uploadedAt!: Date;
  @ApiProperty({
    type: PayoutQrProblemDto,
    nullable: true,
    description: 'The Administrator reported a problem; a new upload ends it',
  })
  problem!: PayoutQrProblemDto | null;
  @ApiProperty({
    format: 'date',
    deprecated: true,
    description:
      'For 1.3.0 builds only: the day 1.3.0 sent, or the upload day. A QR has no last valid day any more.',
  })
  validUntil!: string;
  @ApiProperty({
    enum: payoutQrStandings,
    deprecated: true,
    description:
      'For 1.3.0 builds only: «expired» while a problem is reported, so they ask for a new QR; «valid» otherwise.',
  })
  standing!: (typeof payoutQrStandings)[number];
  @ApiProperty({
    nullable: true,
    type: String,
    description: 'Null for the Administrator while a problem is reported',
  })
  imageUrl!: string | null;
}

export class PayoutQrResultDto {
  @ApiProperty({ type: PayoutQrDto, nullable: true })
  payoutQr!: PayoutQrDto | null;
}

export class SetPayoutQrDto {
  @ApiProperty({ format: 'uuid' }) imageAssetId!: string;
  @ApiPropertyOptional({
    format: 'date',
    deprecated: true,
    description:
      'Sent by 1.3.0 builds only; a QR has no last valid day any more',
  })
  validUntil?: string;
}

export const parseSetPayoutQr = (value: unknown) =>
  z
    .strictObject({
      imageAssetId: z.uuid(),
      validUntil: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    })
    .safeParse(value);

export class ReportPayoutQrProblemDto {
  @ApiPropertyOptional({
    maxLength: 140,
    description: '«¿Qué problema tiene?», optional',
  })
  reason?: string;
}

export const parseReportPayoutQrProblem = (value: unknown) =>
  z.strictObject({ reason: z.string().optional() }).safeParse(value ?? {});

const civilText = (date: Date) => date.toISOString().slice(0, 10);

export const toPayoutQrDto = (
  qr: PayoutQr | null,
  imageUrl: (qr: PayoutQr) => string | null,
): PayoutQrResultDto => ({
  payoutQr:
    qr === null
      ? null
      : {
          id: qr.id,
          uploadedAt: qr.uploadedAt,
          problem: qr.problem,
          validUntil: civilText(qr.validUntil ?? qr.uploadedAt),
          standing: qr.problem === null ? 'valid' : 'expired',
          imageUrl: imageUrl(qr),
        },
});
