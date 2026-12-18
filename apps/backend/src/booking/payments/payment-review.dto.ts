import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import {
  decodeNotificationCursor,
  type NotificationCursor,
} from '../../notifications/notification-cursor';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import { PaymentDto } from './payments.dto';

// S11's queue and S12/AW29's «Revisar pago».
export class PendingPaymentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  clientName!: string;

  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'The Client photo (FIX-041), null while her initials stand in',
  })
  clientPhoto!: ClientPhotoDto | null;

  @ApiProperty({
    description: 'What is sold: the Plan name, or «Evaluación nutricional»',
  })
  planName!: string;

  @ApiPropertyOptional({
    enum: ['plan', 'evaluation'],
    description:
      'Walkthrough n.º 65: a Plan sale or a paid Evaluation. Older builds ignore it.',
  })
  kind?: 'plan' | 'evaluation';

  @ApiPropertyOptional({
    format: 'date-time',
    description:
      'Walkthrough n.º 65: when the paid Evaluation is; absent on a Plan sale.',
  })
  evaluationStartsAt?: Date;

  @ApiProperty({ minimum: 1 })
  amountDueCentavos!: number;

  @ApiProperty({ format: 'date-time' })
  submittedAt!: Date;

  @ApiProperty()
  receiptAvailable!: boolean;

  @ApiPropertyOptional({
    enum: [true],
    description:
      'Follow-up 331: a new receipt for an observed, confirmed sale («Regularización»). Older builds ignore it.',
  })
  regularization?: true;
}

export class PaymentReceiptDto {
  @ApiProperty({ format: 'uuid' })
  imageAssetId!: string;

  @ApiProperty({ enum: ['image/jpeg', 'image/png', 'image/webp'] })
  mediaType!: string;
}

export class PaymentReviewDto extends PaymentDto {
  @ApiProperty()
  clientName!: string;

  @ApiPropertyOptional({
    description:
      'FIX-052: the Payment is for her next Plan, queued after a Plan she still has; startsOn is when it begins. Older builds ignore it.',
  })
  nextPlan?: boolean;

  @ApiPropertyOptional({
    enum: ['plan', 'evaluation'],
    description:
      'FIX-052: what was sold; only a Plan names its start. Older builds ignore it.',
  })
  kind?: 'plan' | 'evaluation';

  @ApiPropertyOptional({
    format: 'date-time',
    description:
      'Walkthrough n.º 65: when the paid Evaluation is; absent on a Plan sale.',
  })
  evaluationStartsAt?: Date;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'Walkthrough n.º 73: the discount taken off planPriceCentavos, in BOB centavos. Older builds ignore it.',
  })
  discountCentavos?: number;

  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'The Client photo (FIX-041), null while her initials stand in',
  })
  clientPhoto!: ClientPhotoDto | null;

  @ApiPropertyOptional({ type: PaymentReceiptDto, nullable: true })
  receipt!: PaymentReceiptDto | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'Authenticated backend route streaming the receipt while it is retained',
  })
  receiptUrl!: string | null;

  @ApiPropertyOptional({
    description:
      'Follow-up 329: the full name of the Staff member who decided it; absent while pending. Older builds ignore it.',
  })
  decidedByName?: string;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Follow-up 329: when a confirmed sale was voided.',
  })
  voidedAt?: Date;

  @ApiPropertyOptional({
    description: 'Follow-up 329: the full name of who voided it.',
  })
  voidedByName?: string;

  @ApiPropertyOptional({
    description: 'Follow-up 331 (S5): why it was voided; Staff only.',
  })
  voidReason?: string;

  @ApiPropertyOptional({
    format: 'date-time',
    description:
      'Follow-up 331: when the sale was observed; kept after a void, absent once regularized.',
  })
  observedAt?: Date;

  @ApiPropertyOptional({
    description: 'Follow-up 331: the full name of who observed it.',
  })
  observedByName?: string;

  @ApiPropertyOptional({
    description: 'Follow-up 331: why it was observed, as the Client reads it.',
  })
  observeReason?: string;

  @ApiPropertyOptional({
    description:
      'Follow-up 331: true while the Observation holds her Plan. Older builds ignore it.',
  })
  paused?: boolean;

  @ApiPropertyOptional({
    description:
      'Follow-up 331: a new receipt waits for review; receipt and receiptUrl show it.',
  })
  regularizationPending?: boolean;
}

// Follow-up 329 «Revisados»: a decided transfer and who decided it.
export class DecidedPaymentDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  clientName!: string;

  @ApiProperty({ type: ClientPhotoDto, nullable: true })
  clientPhoto!: ClientPhotoDto | null;

  @ApiProperty({
    description: 'What is sold: the Plan name, or «Evaluación nutricional»',
  })
  planName!: string;

  @ApiProperty({ enum: ['plan', 'evaluation'] })
  kind!: 'plan' | 'evaluation';

  @ApiProperty({ minimum: 1 })
  amountDueCentavos!: number;

  @ApiProperty({
    enum: ['approved', 'rejected', 'voided'],
    description: 'voided: approved, then voided later',
  })
  outcome!: 'approved' | 'rejected' | 'voided';

  @ApiProperty({ format: 'date-time' })
  decidedAt!: Date;

  @ApiProperty({ description: 'The full name of who decided it' })
  decidedByName!: string;

  @ApiPropertyOptional({ format: 'date-time' })
  voidedAt?: Date;

  @ApiPropertyOptional({ description: 'The full name of who voided it' })
  voidedByName?: string;

  @ApiPropertyOptional({
    format: 'date-time',
    description: 'Follow-up 331: when it was observed, until regularized',
  })
  observedAt?: Date;

  @ApiPropertyOptional({
    description: 'Follow-up 331: the full name of who observed it',
  })
  observedByName?: string;

  @ApiPropertyOptional({
    description: 'Follow-up 331: true while the Observation holds her Plan',
  })
  paused?: boolean;

  @ApiPropertyOptional({
    description:
      'AFT-042: her new receipt arrived and waits in «Por confirmar». Older builds ignore it.',
  })
  regularizationPending?: boolean;
}

export class DecidedPaymentPageDto {
  @ApiProperty({ type: DecidedPaymentDto, isArray: true })
  items!: DecidedPaymentDto[];

  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Pass as cursor for the next page; null on the last page',
  })
  nextCursor!: string | null;
}

// «Revisados» loads a page at a time (follow-up 329).
const decidedPageSize = { default: 30, max: 50 } as const;

const decidedQuerySchema = z.object({
  cursor: z.string().min(1).optional(),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(decidedPageSize.max)
    .default(decidedPageSize.default),
});

/** `GET …/payments/decided`'s query, or null when it is invalid. */
export const parseDecidedPaymentsQuery = (
  query: unknown,
): { after: NotificationCursor | null; limit: number } | null => {
  const parsed = decidedQuerySchema.safeParse(query ?? {});
  if (!parsed.success) return null;
  const { cursor, limit } = parsed.data;
  if (cursor === undefined) return { after: null, limit };
  const after = decodeNotificationCursor(cursor);
  return after === null ? null : { after, limit };
};
