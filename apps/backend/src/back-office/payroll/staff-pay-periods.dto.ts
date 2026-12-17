import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import type { StaffPayPeriodView } from './staff-pay-periods';

export const trainerPayPeriods = [
  'DAILY',
  'WEEKLY',
  'SEMIMONTHLY',
  'MONTHLY',
] as const;

const civilText = (date: Date) => date.toISOString().slice(0, 10);

export class StaffPayPeriodShortDto {
  @ApiProperty({ example: '2026-12-21', description: 'Its first day' })
  from!: string;
  @ApiProperty({
    example: '2027-01-01',
    description: 'The day after its last day (exclusive)',
  })
  until!: string;
}

export class StaffPayPeriodChangeDto {
  @ApiProperty({ enum: trainerPayPeriods })
  period!: (typeof trainerPayPeriods)[number];
  @ApiProperty({ example: '2027-01-01', description: 'Its first day' })
  startsOn!: string;
  @ApiProperty({
    type: StaffPayPeriodShortDto,
    nullable: true,
    description: 'The days before it, paid apart as one short period',
  })
  short!: StaffPayPeriodShortDto | null;
}

export class StaffPayPeriodDto {
  @ApiProperty({
    enum: trainerPayPeriods,
    description:
      'How she is paid today: daily, weekly (Monday to Sunday), per quincena (1-15 / 16-end) or monthly',
  })
  period!: (typeof trainerPayPeriods)[number];
  @ApiProperty({
    type: StaffPayPeriodChangeDto,
    nullable: true,
    description: 'A change waiting to start, if any',
  })
  change!: StaffPayPeriodChangeDto | null;
}

export class ChangeStaffPayPeriodDto {
  @ApiProperty({ enum: trainerPayPeriods })
  period!: (typeof trainerPayPeriods)[number];
}

export const parseChangeStaffPayPeriod = (value: unknown) =>
  z.strictObject({ period: z.enum(trainerPayPeriods) }).safeParse(value);

export const toStaffPayPeriodDto = (
  view: StaffPayPeriodView,
): StaffPayPeriodDto => ({
  period: view.period,
  change:
    view.change === null
      ? null
      : {
          period: view.change.period,
          startsOn: civilText(view.change.startsOn),
          short:
            view.change.short === null
              ? null
              : {
                  from: civilText(view.change.short.from),
                  until: civilText(view.change.short.until),
                },
        },
});
