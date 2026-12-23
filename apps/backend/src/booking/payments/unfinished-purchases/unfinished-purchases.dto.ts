import { ApiProperty } from '@nestjs/swagger';
import { ClientPhotoDto } from '../../client/client-discovery.dto';
import type { UnfinishedPurchase } from './unfinished-purchase';

export class UnfinishedPurchaseDto {
  @ApiProperty({ format: 'uuid' }) purchaseIntentId!: string;
  @ApiProperty({ format: 'uuid' }) clientId!: string;
  @ApiProperty() name!: string;
  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'Her photo (FIX-041), null while her initials stand in',
  })
  photo!: ClientPhotoDto | null;
  @ApiProperty({ type: String, nullable: true }) phone!: string | null;
  @ApiProperty({ type: 'integer', description: 'Classes of the Plan' })
  classAllowance!: number;
  @ApiProperty({
    type: 'integer',
    nullable: true,
    description: 'What she would pay; null for the Coordinator (ADR-0102)',
  })
  amountDueCentavos!: number | null;
  @ApiProperty({ description: 'She uploaded the photo and did not send it' })
  hasReceipt!: boolean;
  @ApiProperty({ format: 'date-time' }) expiresAt!: Date;
  @ApiProperty({ description: 'Before its deadline: it may be closed' })
  open!: boolean;
  @ApiProperty({
    description: 'Whether to write to her now, or only after the deadline',
  })
  contactable!: boolean;
  @ApiProperty({ description: 'Closing it frees her founder place' })
  holdsFounderPlace!: boolean;
}

export class UnfinishedPurchaseListDto {
  @ApiProperty({ type: UnfinishedPurchaseDto, isArray: true })
  items!: UnfinishedPurchase[];
  @ApiProperty({ type: 'integer' }) totalItems!: number;
}

export class OpenPurchaseDto {
  @ApiProperty({
    type: UnfinishedPurchaseDto,
    nullable: true,
    description: 'The purchase that stops a sale, or null',
  })
  purchase!: UnfinishedPurchase | null;
}
