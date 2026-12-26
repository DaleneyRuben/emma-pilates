import { ApiProperty } from '@nestjs/swagger';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import type { FirstClassItem, FirstClassOrigin } from './first-class-list';

export class FirstClassItemDto implements FirstClassItem {
  @ApiProperty({ format: 'uuid' }) clientId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'Her photo (FIX-041), null while her initials stand in',
  })
  photo!: ClientPhotoDto | null;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ description: 'False when she missed it' }) attended!: boolean;
  @ApiProperty({ enum: ['guest', 'single_class'] }) origin!: FirstClassOrigin;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Who invited her, for a guest',
  })
  hostName!: string | null;
  @ApiProperty({ format: 'date-time' }) startsAt!: Date;
  @ApiProperty() classTypeName!: string;
  @ApiProperty() trainerName!: string;
}

export class FirstClassMonthDto {
  @ApiProperty({
    type: 'integer',
    description: 'Came for the first time this month',
  })
  came!: number;
  @ApiProperty({ type: 'integer', description: 'Of those, bought a Plan' })
  bought!: number;
  @ApiProperty({ type: 'integer', description: 'Of those, no Plan yet' })
  withoutPlan!: number;
}

export class FirstClassListDto {
  @ApiProperty({
    type: FirstClassItemDto,
    isArray: true,
    description: 'Missed the first class',
  })
  missed!: FirstClassItemDto[];
  @ApiProperty({
    type: FirstClassItemDto,
    isArray: true,
    description: 'Came and bought no Plan',
  })
  came!: FirstClassItemDto[];
  @ApiProperty({ type: FirstClassMonthDto }) month!: FirstClassMonthDto;
  @ApiProperty({ type: 'integer' }) totalItems!: number;
}
