import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import { isCivilDate } from '../payments/freeze.dto';

export const closureReasons = [
  'blockades',
  'holiday',
  'repairs',
  'other',
] as const;

export type ClosureReason = (typeof closureReasons)[number];

const civilDate = z
  .string()
  .refine(isCivilDate)
  .transform((value) => new Date(`${value}T00:00:00.000Z`));
const dates = { startsOn: civilDate, endsOn: civilDate };

export const studioClosureDatesSchema = z.strictObject(dates);
export const closeStudioSchema = z.strictObject({
  ...dates,
  reason: z.enum(closureReasons),
  customReason: z.string().nullable().optional(),
  addsDays: z.boolean(),
});

export class StudioClosureDatesDto {
  @ApiProperty({
    format: 'date',
    description: 'The first closed day, today or later',
  })
  startsOn!: string;

  @ApiProperty({
    format: 'date',
    description: 'The last closed day, at most 30 days from today',
  })
  endsOn!: string;
}

export class CloseStudioDto extends StudioClosureDatesDto {
  @ApiProperty({ enum: closureReasons })
  reason!: ClosureReason;

  @ApiPropertyOptional({
    type: String,
    nullable: true,
    minLength: 1,
    maxLength: 40,
    description:
      'Required with «other», and only then. Clients read it as typed after «Por», with one full stop at the end',
  })
  customReason?: string | null;

  @ApiProperty({
    description: 'Whether the Plans gain the days: chosen each time',
  })
  addsDays!: boolean;
}

export class StudioClosurePreviewDto {
  @ApiProperty({ minimum: 1, description: 'Days from the first to the last' })
  closedDays!: number;

  @ApiProperty({ minimum: 0, description: 'Classes still to start' })
  classes!: number;

  @ApiProperty({
    minimum: 0,
    description: 'Bookings that return to a Plan or a Guest Pass',
  })
  bookings!: number;

  @ApiProperty({ minimum: 0 })
  evaluations!: number;

  @ApiProperty({
    minimum: 0,
    description:
      'Days the Plans would gain: fewer than closedDays, or none, when an earlier closure already gave some of them',
  })
  daysToAdd!: number;

  @ApiProperty({
    minimum: 0,
    description:
      'Plans running or still to start, Guest Passes and free access included, that would gain days. One that only makes room for them is not counted',
  })
  plansGainingDays!: number;

  @ApiProperty({
    description:
      'Another Branch stays open on some of those days: adding days then starts off. Otherwise it starts on for every reason except «holiday»',
  })
  anotherBranchOpen!: boolean;
}

export class StudioClosureUnreachedDto {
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
      'What her notices say, to write it by WhatsApp: «Cerramos del lun 30 nov al mié 2 dic. Por bloqueos. Tus 2 clases y 3 días volvieron a tu plan.»',
  })
  message!: string;
}

export class StudioClosureDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({ minimum: 0 })
  cancelledClasses!: number;

  @ApiProperty({ minimum: 0 })
  returnedBookings!: number;

  @ApiProperty({ minimum: 0 })
  cancelledEvaluations!: number;

  @ApiProperty({ minimum: 0, description: '0 when the Plans gain nothing' })
  daysAdded!: number;

  @ApiProperty({ minimum: 0 })
  plansGainingDays!: number;

  @ApiProperty({
    type: StudioClosureUnreachedDto,
    isArray: true,
    description:
      'Everybody the closure has something to tell whose phone cannot receive it: those who had a class or an Evaluation first, then those whose Plan gains days',
  })
  unreachedClients!: StudioClosureUnreachedDto[];
}
