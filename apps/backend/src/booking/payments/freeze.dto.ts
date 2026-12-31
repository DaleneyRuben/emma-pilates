import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import { WholeHealthPauseDto } from '../health-pause/whole-health-pause.dto';

// A shape match is not a calendar date: 2026-02-31 rolls into March.
export const isCivilDate = (value: string): boolean =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  new Date(`${value}T00:00:00.000Z`).toISOString().slice(0, 10) === value;

const civilDate = z.string().refine(isCivilDate);

const requestFreezeSchema = z.strictObject({
  subscriptionId: z.uuid(),
  startsOn: civilDate,
  endsOn: civilDate,
  reason: z.string().trim().min(1).max(300),
});

export class RequestFreezeDto {
  @ApiProperty({ format: 'uuid' })
  subscriptionId!: string;

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({ minLength: 1, maxLength: 300 })
  reason!: string;
}

export const parseRequestFreeze = (value: unknown): RequestFreezeDto | null => {
  const result = requestFreezeSchema.safeParse(value);
  return result.success ? result.data : null;
};

export class FreezeRequestDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['requested'] })
  state!: 'requested';
}

// W16 B/C: an optional reason travels with a refusal only; blank is none.
const decideFreezeSchema = z
  .strictObject({
    decision: z.enum(['approved', 'refused']),
    refusalReason: z.string().trim().max(300).optional(),
  })
  .refine(
    (body) =>
      body.decision === 'refused' ||
      body.refusalReason === undefined ||
      body.refusalReason === '',
  )
  .transform(({ refusalReason, ...body }) =>
    refusalReason === undefined || refusalReason === ''
      ? body
      : { ...body, refusalReason },
  );

export class DecideFreezeDto {
  @ApiProperty({ enum: ['approved', 'refused'] })
  decision!: 'approved' | 'refused';

  @ApiPropertyOptional({
    maxLength: 300,
    description:
      'Why it is refused, sent to the Client; only with a refusal (W16)',
  })
  refusalReason?: string;
}

export const parseDecideFreeze = (value: unknown): DecideFreezeDto | null => {
  const result = decideFreezeSchema.safeParse(value);
  return result.success ? result.data : null;
};

export class FreezeDecisionDto {
  @ApiProperty({ enum: ['approved', 'refused'] })
  state!: 'approved' | 'refused';
}

export class FreezeWithdrawalDto {
  @ApiProperty({ enum: ['withdrawn'] })
  state!: 'withdrawn';
}

export class FreezeCancelledBookingDto {
  @ApiProperty({ format: 'uuid' })
  bookingId!: string;

  @ApiProperty({ format: 'date-time' })
  startsAt!: string;

  @ApiProperty()
  classTypeName!: string;

  @ApiProperty()
  branchName!: string;
}

export class FreezeReviewDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiPropertyOptional({
    enum: ['freeze', 'health'],
    description:
      'health: a pause the studio granted for her health, already decided; its id opens the health pause (1.7.0)',
  })
  kind?: 'freeze' | 'health';

  @ApiPropertyOptional({
    format: 'uuid',
    description:
      'Only with kind health: whose file has the pause, to open its detail (1.7.0)',
  })
  clientId?: string;

  @ApiProperty()
  clientName!: string;

  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'The Client photo (FIX-041), null while her initials stand in',
  })
  clientPhoto!: ClientPhotoDto | null;

  @ApiProperty()
  planName!: string;

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'Classes her Plan has left, as Revisar congelamiento says (FIX-091)',
  })
  remainingClassAllowance?: number;

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty()
  reason!: string;

  @ApiProperty({ enum: ['requested', 'approved', 'refused', 'withdrawn'] })
  state!: 'requested' | 'approved' | 'refused' | 'withdrawn';

  @ApiPropertyOptional({
    format: 'date',
    description: "The plan's end before this Freeze (walkthrough finding 52)",
  })
  planEndsOn?: string;

  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    description:
      "The plan's end once this Freeze is approved; null when it was refused or withdrawn",
  })
  planEndsOnAfter?: string | null;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'The start of her next plan, or of a sale still to confirm, before this Freeze. Absent when nothing comes after the plan or nothing moves (1.7.0)',
  })
  nextPlanStartsOn?: string;

  @ApiPropertyOptional({
    format: 'date',
    description:
      'That start once this Freeze is approved. Travels with nextPlanStartsOn (1.7.0)',
  })
  nextPlanStartsOnAfter?: string;

  @ApiPropertyOptional({
    type: () => FreezeCancelledBookingDto,
    isArray: true,
    description:
      'Every booking the approval cancels, on the paused days or in the next plan before its new start, soonest first; each class comes back to her plan. Only while the request is to decide; empty when it cancels none (1.7.0)',
  })
  cancelledBookings?: FreezeCancelledBookingDto[];

  @ApiPropertyOptional({
    description:
      "The plan's payment is to regularize, so approving is refused until an Administrator resolves it. Only while the request is to decide (audit V05-02)",
  })
  paymentHeld?: boolean;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  decidedAt?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'The Staff Member who approved or refused it, or the Client who withdrew it',
  })
  decidedByName?: string | null;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'Why it was refused, as the Client was told (W16)',
  })
  refusalReason?: string | null;

  @ApiPropertyOptional({
    type: () => WholeHealthPauseDto,
    description:
      'Only with kind health, when a renewal split the pause between two plans: all of it, the same on each of its rows, to show it once (1.7.0)',
  })
  wholePause?: WholeHealthPauseDto;
}

export class FreezeSummaryDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ enum: ['requested', 'approved', 'refused', 'withdrawn'] })
  state!: 'requested' | 'approved' | 'refused' | 'withdrawn';

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiPropertyOptional({ type: String, nullable: true })
  reason!: string | null;
}
