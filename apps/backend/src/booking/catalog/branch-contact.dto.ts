import { ApiProperty } from '@nestjs/swagger';

export class BranchWhatsappNumberDto {
  @ApiProperty({
    example: '+59169041516',
    description: 'E.164 number, digits only after the plus sign.',
  })
  phone!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    maxLength: 40,
    description: 'Optional label the app shows next to the number.',
  })
  label!: string | null;
}

// «El estudio» (follow-up 332): how a Client reaches a Branch.
export class BranchContactDto {
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'Google Maps link behind «Cómo llegar»; https only.',
  })
  mapsUrl!: string | null;

  // Always sent; optional in the contract so an app from before it compiles.
  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    description: 'Google link behind «Dejar una reseña en Google».',
  })
  reviewUrl?: string | null;

  @ApiProperty({ type: BranchWhatsappNumberDto, isArray: true, maxItems: 5 })
  whatsappNumbers!: BranchWhatsappNumberDto[];
}

export class BranchDirectoryDto extends BranchContactDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty()
  address!: string;
}
