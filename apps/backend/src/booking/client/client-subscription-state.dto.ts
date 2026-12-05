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
