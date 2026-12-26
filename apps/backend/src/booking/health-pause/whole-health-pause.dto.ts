import { ApiProperty } from '@nestjs/swagger';
import type { WholePause } from './whole-health-pause';

export class HealthPauseHalfDto {
  @ApiProperty({ format: 'uuid', description: 'The row this half is' })
  id!: string;

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty()
  planName!: string;

  @ApiProperty({
    format: 'date',
    description:
      "The plan's end before this half was granted, as its own row says it",
  })
  planEndsOnBefore!: string;

  @ApiProperty({
    format: 'date',
    description: "That plan's end now",
  })
  planEndsOn!: string;
}

export class WholeHealthPauseDto {
  @ApiProperty({
    format: 'uuid',
    description: 'Rows with the same one are the same pause',
  })
  id!: string;

  @ApiProperty({
    enum: ['scheduled', 'active', 'ended', 'removed'],
    description:
      'Of the whole pause: active from the first day of its first half',
  })
  state!: 'scheduled' | 'active' | 'ended' | 'removed';

  @ApiProperty({ format: 'date' })
  startsOn!: string;

  @ApiProperty({ format: 'date' })
  endsOn!: string;

  @ApiProperty({ format: 'date' })
  canBookFrom!: string;

  @ApiProperty({
    type: HealthPauseHalfDto,
    isArray: true,
    description:
      'First to last. Only one when the other was taken off: that row still carries this pause, and is not shown apart',
  })
  halves!: HealthPauseHalfDto[];
}

const civil = (date: Date): string => date.toISOString().slice(0, 10);

/** Nothing at all for a pause no renewal split. */
export const wholePauseField = (
  whole: WholePause | undefined,
): { wholePause?: WholeHealthPauseDto } =>
  whole === undefined
    ? {}
    : {
        wholePause: {
          ...whole,
          startsOn: civil(whole.startsOn),
          endsOn: civil(whole.endsOn),
          canBookFrom: civil(whole.canBookFrom),
          halves: whole.halves.map((half) => ({
            ...half,
            startsOn: civil(half.startsOn),
            endsOn: civil(half.endsOn),
            planEndsOnBefore: civil(half.planEndsOnBefore),
            planEndsOn: civil(half.planEndsOn),
          })),
        },
      };
