import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { isCivilDate } from '../payments/freeze.dto';
import { WholeHealthPauseDto } from './whole-health-pause.dto';

const civilDate = z
  .string()
  .refine(isCivilDate)
  .transform((value) => new Date(`${value}T00:00:00.000Z`));
const note = z.string().trim().max(500).nullable().optional();
const version = z.int().min(1);
const dates = { startsOn: civilDate, endsOn: civilDate };

export const healthPauseDatesSchema = z.strictObject(dates);
export const grantHealthPauseSchema = z.strictObject({ ...dates, note });
export const changeHealthPauseSchema = z.strictObject({
  ...dates,
  note,
  version,
});
export const endHealthPauseSchema = z.strictObject({ version });
/** No dates: what ending it, or removing it before it starts, would do. */
export const previewHealthPauseSchema = z.union([
  healthPauseDatesSchema,
  z.strictObject({ end: z.literal(true) }),
]);

export class HealthPauseDatesDto {
  @ApiProperty({ format: 'date', description: 'The first paused day' })
  startsOn!: string;

  @ApiProperty({
    format: 'date',
    description: 'The last paused day; she can book from the next one',
  })
  endsOn!: string;
}

export class GrantHealthPauseDto extends HealthPauseDatesDto {
  @ApiPropertyOptional({ type: String, nullable: true, maxLength: 500 })
  note?: string | null;
}

export class ChangeHealthPauseDto extends HealthPauseDatesDto {
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    maxLength: 500,
    description: 'Left out, the note stays; null erases it',
  })
  note?: string | null;

  @ApiProperty({ minimum: 1, description: 'The version that was read' })
  version!: number;
}

export class PreviewHealthPauseChangeDto {
  @ApiPropertyOptional({ format: 'date' })
  startsOn?: string;

  @ApiPropertyOptional({ format: 'date' })
  endsOn?: string;

  @ApiPropertyOptional({
    enum: [true],
    description: 'Instead of the dates: what ending or removing it would do',
  })
  end?: true;
}

export class EndHealthPauseDto {
  @ApiProperty({ minimum: 1, description: 'The version that was read' })
  version!: number;
}

export class HealthPauseIdDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;
}

export class HealthPauseChangeDto {
  @ApiProperty({ enum: ['granted', 'changed', 'ended', 'removed'] })
  kind!: 'granted' | 'changed' | 'ended' | 'removed';

  @ApiProperty({ type: String, format: 'date', nullable: true })
  startsOn!: string | null;

  @ApiProperty({ type: String, format: 'date', nullable: true })
  endsOn!: string | null;

  @ApiProperty({ format: 'date' })
  planEndsOn!: string;

  @ApiProperty({ format: 'date-time' })
  changedAt!: string;

  @ApiProperty({ type: String, nullable: true })
  changedByName!: string | null;
}

export class HealthPauseDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ minimum: 1 })
  version!: number;

  @ApiProperty({ enum: ['scheduled', 'active', 'ended', 'removed'] })
  state!: 'scheduled' | 'active' | 'ended' | 'removed';

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({ format: 'date' })
  canBookFrom!: string;

  @ApiProperty()
  planName!: string;

  @ApiProperty({
    format: 'date',
    description: "The plan's end before the pause was granted",
  })
  planEndsOnBefore!: string;

  @ApiProperty({
    format: 'date',
    description: "The plan's end as the last change of the pause left it",
  })
  planEndsOn!: string;

  @ApiProperty({
    description:
      'Whether the person reading may move its first day: false once it ended, and for the Coordinator when it began before earliestStartsOn',
  })
  canChangeFirstDay!: boolean;

  @ApiProperty({ type: String, nullable: true, maxLength: 500 })
  note!: string | null;

  @ApiProperty({
    type: HealthPauseChangeDto,
    isArray: true,
    description: 'Who granted, changed or ended it, oldest first',
  })
  changes!: HealthPauseChangeDto[];

  @ApiPropertyOptional({
    type: () => WholeHealthPauseDto,
    description:
      'Only when a renewal split the pause between two plans: all of it, the same on each of its rows, to show it once (1.7.0)',
  })
  wholePause?: WholeHealthPauseDto;
}

export const healthPauseBlockers = [
  'health_pause_no_plan',
  'health_pause_payment_observed',
  'health_pause_no_classes_left',
] as const;

export class ClientHealthPausesDto {
  @ApiProperty({
    type: HealthPauseDto,
    isArray: true,
    description: 'Newest first, those ended or removed included',
  })
  pauses!: HealthPauseDto[];

  @ApiProperty({
    type: String,
    enum: healthPauseBlockers,
    nullable: true,
    description: 'Why no pause can be granted now, whatever the dates',
  })
  blocker!: (typeof healthPauseBlockers)[number] | null;

  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    description: 'The payment to regularize; only for the Administrator',
  })
  observedPaymentId!: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'The last day she came: a pause can start after it',
  })
  lastAttendedOn!: string | null;

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'The earliest first day the person reading may choose; null for the Administrator, who has no limit. A pause that began before it keeps its first day',
  })
  earliestStartsOn!: string | null;
}

export class HealthPauseSessionDto {
  @ApiProperty({ format: 'date-time' })
  startsAt!: string;

  @ApiProperty()
  classTypeName!: string;

  @ApiProperty()
  branchName!: string;
}

export class HealthPauseClassDto extends HealthPauseSessionDto {
  @ApiProperty({ format: 'uuid' })
  bookingId!: string;

  @ApiProperty({
    enum: ['cancelled', 'no_show', 'unmarked', 'late_cancellation'],
  })
  reason!: 'cancelled' | 'no_show' | 'unmarked' | 'late_cancellation';
}

export class HealthPausePlanDto {
  @ApiProperty({ format: 'uuid' })
  subscriptionId!: string;

  @ApiProperty()
  planName!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOnAfter!: string;
}

export class HealthPauseNextPlanDto {
  @ApiProperty()
  planName!: string;

  @ApiProperty({ description: 'Its payment is not confirmed yet' })
  pending!: boolean;

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  startsOnAfter!: string;
}

export class HealthPauseFreezeDto {
  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({
    enum: ['request_withdrawn', 'removed', 'shortened', 'restored'],
  })
  effect!: 'request_withdrawn' | 'removed' | 'shortened' | 'restored';

  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'Its last day now; null when it is taken away',
  })
  endsOnAfter!: string | null;
}

export class HealthPausePreviewDto {
  @ApiProperty({ enum: ['grant', 'change', 'end', 'remove'] })
  action!: 'grant' | 'change' | 'end' | 'remove';

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({ minimum: 1, description: 'Both ends included' })
  days!: number;

  @ApiProperty({ format: 'date' })
  canBookFrom!: string;

  @ApiProperty({ type: HealthPausePlanDto })
  plan!: HealthPausePlanDto;

  @ApiPropertyOptional({
    type: HealthPausePlanDto,
    isArray: true,
    description:
      'The other plan a pause split by a renewal is on: ending it closes both halves. Older builds ignore it (1.7.0)',
  })
  otherPlans?: HealthPausePlanDto[];

  @ApiProperty({
    type: HealthPauseNextPlanDto,
    isArray: true,
    description: 'Only the plans that move',
  })
  nextPlans!: HealthPauseNextPlanDto[];

  @ApiProperty({
    type: HealthPauseFreezeDto,
    isArray: true,
    description: 'The normal pauses it changes',
  })
  freezes!: HealthPauseFreezeDto[];

  @ApiProperty({ type: HealthPauseClassDto, isArray: true })
  returnedClasses!: HealthPauseClassDto[];

  @ApiProperty({
    type: HealthPauseClassDto,
    isArray: true,
    description: 'Bookings it cancels; their classes come back too',
  })
  cancelledBookings!: HealthPauseClassDto[];

  @ApiProperty({
    type: HealthPauseClassDto,
    isArray: true,
    description: 'Classes given back before that count as used again',
  })
  countedAgain!: HealthPauseClassDto[];

  @ApiPropertyOptional({
    minimum: 0,
    description:
      'Bookings this pause had cancelled on days it no longer pauses: they are not booked again, and their classes stay in her plan. 0 when granting',
  })
  cancelledBookingsNotRestored?: number;

  @ApiProperty({
    type: HealthPauseSessionDto,
    isArray: true,
    description: 'Waitlists she leaves',
  })
  waitlists!: HealthPauseSessionDto[];

  @ApiProperty({ description: 'She gets back the founder place she had lost' })
  recoversFounderPlace!: boolean;

  @ApiProperty()
  notifiesClient!: boolean;
}
