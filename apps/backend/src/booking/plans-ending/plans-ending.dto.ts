import { ApiProperty } from '@nestjs/swagger';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import {
  planEndingGroups,
  type PlanEnding,
  type PlanEndingGroup,
} from './plans-ending';

const civil = (date: Date) => date.toISOString().slice(0, 10);

export class PlanEndingDto {
  @ApiProperty({ format: 'uuid' }) clientId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'Her photo (FIX-041), null while her initials stand in',
  })
  photo!: ClientPhotoDto | null;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ format: 'date' }) planEndsOn!: string;
  @ApiProperty({
    type: 'integer',
    minimum: 0,
    description: 'Classes she can still book, extra ones too',
  })
  classesLeft!: number;
  @ApiProperty({
    enum: planEndingGroups,
    description: 'The first one is also for two classes or fewer',
  })
  group!: PlanEndingGroup;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'Last day the next Plan may start and keep the founder discount',
  })
  discountUntil!: string | null;
}

export class PlanEndingListDto {
  @ApiProperty({ type: PlanEndingDto, isArray: true }) items!: PlanEndingDto[];
  @ApiProperty({ type: 'integer' }) totalItems!: number;
}

export const toPlanEndingListDto = (
  items: readonly PlanEnding[],
): PlanEndingListDto => ({
  items: items.map((item) => ({
    ...item,
    planEndsOn: civil(item.planEndsOn),
    discountUntil:
      item.discountUntil === null ? null : civil(item.discountUntil),
  })),
  totalItems: items.length,
});
