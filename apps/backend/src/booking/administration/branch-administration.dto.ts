import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import { branchContactInput } from '../catalog/branch-contact';
import { BranchWhatsappNumberDto } from '../catalog/branch-contact.dto';

const text = (max: number) => z.string().trim().min(1).max(max);

export class AdminBranchDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() address!: string;
  // Always sent; optional in the contract so the admin web before its
  // redesign, which does not read them, keeps compiling (owner, 2026-12-05).
  @ApiProperty({ type: String, nullable: true, required: false })
  mapsUrl?: string | null;
  @ApiProperty({ type: String, nullable: true, required: false })
  reviewUrl?: string | null;
  @ApiProperty({
    type: BranchWhatsappNumberDto,
    isArray: true,
    required: false,
  })
  whatsappNumbers?: BranchWhatsappNumberDto[];
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  archivedAt!: Date | null;
}

export class BranchInputDto {
  @ApiProperty({ maxLength: 80 }) name!: string;
  @ApiProperty({ maxLength: 160 }) address!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: 500,
    example: 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7',
    description: 'https Google Maps link; omit to keep, empty or null clears.',
  })
  mapsUrl?: string | null;
  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: 500,
    example: 'https://g.page/r/CdEfGh123/review',
    description:
      'https link on a Google address; omit to keep, empty or null clears.',
  })
  reviewUrl?: string | null;
  @ApiProperty({
    type: BranchWhatsappNumberDto,
    isArray: true,
    required: false,
    maxItems: 5,
    description: 'Replaces the list in this order; omit to keep it.',
  })
  whatsappNumbers?: BranchWhatsappNumberDto[];
}

export const parseBranchInput = (value: unknown) =>
  z
    .strictObject({ name: text(80), address: text(160) })
    .extend(branchContactInput.shape)
    .safeParse(value);
