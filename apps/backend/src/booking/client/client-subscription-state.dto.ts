import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ClientFreezeDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['requested', 'approved', 'refused', 'withdrawn'] })
  state!: 'requested' | 'approved' | 'refused' | 'withdrawn';

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'Where her next plan starts without this Freeze. Requested: today. Approved: before the approval moved it; absent when it moved none or that plan has changed since. Never for a refused, a withdrawn or a health one (1.7.0)',
  })
  nextPlanStartsOn?: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'Where that plan starts with this Freeze. Requested: if it is approved. Approved: today. Travels with nextPlanStartsOn (1.7.0)',
  })
  nextPlanStartsOnAfter?: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'Where the current plan ends if this Freeze is approved, without adding again the days the studio already gave back (booking ADR-0024). Only while requested',
  })
  planEndsOnAfter?: string;
}

export class ClientOtherPauseDto {
  @ApiProperty({ format: 'date', description: 'The first paused day' })
  startsOn!: string;

  @ApiProperty({ format: 'date', description: 'The last paused day' })
  endsOn!: string;
}

// Booking ADR-0015 (follow-up 331): an Observation holds her current Plan
// until a new receipt for the same Payment is approved.
export class ClientPauseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'The observed Payment; the new receipt goes on it',
  })
  paymentId!: string;

  @ApiProperty({ description: 'Why it was observed, as Staff wrote it' })
  reason!: string;

  @ApiProperty({ format: 'date-time' })
  observedAt!: string;

  @ApiProperty({ minimum: 1, description: 'The same amount, in BOB centavos' })
  amountDueCentavos!: number;

  @ApiProperty({
    enum: ['awaiting_receipt', 'in_review', 'rejected'],
    description:
      'awaiting_receipt: she has sent none; in_review: Staff are checking it; rejected: the last one was refused, she may send another',
  })
  regularization!: 'awaiting_receipt' | 'in_review' | 'rejected';

  @ApiPropertyOptional({ description: 'Why the last receipt was refused' })
  rejectionReason?: string;
}

export class ClientObservedPaymentDto extends ClientPauseDto {
  @ApiProperty({ description: 'The Plan that Payment bought' })
  planName!: string;
}
