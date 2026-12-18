import { ApiProperty } from '@nestjs/swagger';

export class ClientFirstClassDto {
  @ApiProperty({ format: 'uuid' })
  bookingId!: string;

  @ApiProperty({ type: String, format: 'date-time' })
  startsAt!: string;
}

// Follow-up 332: what Inicio's plan card and the one-time welcome need.
export class ClientHomeDto {
  @ApiProperty({
    description: 'Whether the Client already saw the welcome screen.',
  })
  welcomeSeen!: boolean;

  @ApiProperty({
    minimum: 0,
    description:
      'Classes attended this week, Monday to Sunday in Bolivia; no-shows and upcoming classes do not count.',
  })
  attendedThisWeek!: number;

  @ApiProperty({
    description:
      'Whether the Client ever made a Booking, past or upcoming, a cancelled one included.',
  })
  hasBooked!: boolean;

  @ApiProperty({
    type: ClientFirstClassDto,
    nullable: true,
    description:
      'The next class of a Client who has never had a class start; null otherwise.',
  })
  firstClass!: ClientFirstClassDto | null;

  @ApiProperty({
    description:
      'Whether the Client asked to hear when the preventa starts (follow-up 338b).',
  })
  presaleInterestRequested!: boolean;
}
