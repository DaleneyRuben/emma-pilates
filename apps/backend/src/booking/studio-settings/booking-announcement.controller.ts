import {
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiProperty,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { run } from '../administration/administration-http';
import { ClientPhotoDto } from '../client/client-discovery.dto';
import type {
  BookingAnnouncement,
  BookingAnnouncementOperations,
} from './booking-announcement';
import { BookingAnnouncementError } from './booking-announcement-error';

export const bookingAnnouncementOperations = Symbol(
  'bookingAnnouncementOperations',
);

export class ClientWithoutNoticesDto {
  @ApiProperty({ format: 'uuid' })
  clientId!: string;

  @ApiProperty()
  name!: string;

  @ApiProperty({ type: ClientPhotoDto, nullable: true })
  photo!: ClientPhotoDto | null;

  @ApiProperty({ type: String, nullable: true })
  phone!: string | null;
}

export class BookingAnnouncementDto {
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'The Opening Date ahead, or null when there is nothing to announce',
  })
  openingDate!: string | null;

  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When booking was announced; it happens once',
  })
  announcedAt!: string | null;

  @ApiProperty({
    description: 'Classes from the Opening Date through the six days after it',
  })
  firstWeekClasses!: number;

  @ApiProperty({
    description:
      'Clients with a confirmed Plan yet to start, or the ones told once announced',
  })
  buyers!: number;

  @ApiProperty({
    type: ClientWithoutNoticesDto,
    isArray: true,
    description: 'Those of them no phone notice reaches',
  })
  withoutNotices!: ClientWithoutNoticesDto[];
}

const toDto = (view: BookingAnnouncement): BookingAnnouncementDto => ({
  ...view,
  announcedAt: view.announcedAt?.toISOString() ?? null,
});

const runAnnouncement = <Result>(
  work: () => Promise<Result>,
): Promise<Result> =>
  run(async () => {
    try {
      return await work();
    } catch (error) {
      if (error instanceof BookingAnnouncementError) {
        throw new HttpException(
          { code: error.code, detail: error.message },
          HttpStatus.CONFLICT,
        );
      }
      throw error;
    }
  });

// «Avisar que ya pueden reservar» (booking ADR-0022): the Administrator's
// alone, to see and to press. It names Clients, so nothing is cached.
@Controller({ path: 'administrator/booking-announcement', version: '1' })
@ApiBearerAuth()
export class BookingAnnouncementController {
  constructor(
    @Inject(bookingAnnouncementOperations)
    private readonly operations: BookingAnnouncementOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'getBookingAnnouncement' })
  @ApiOkResponse({ type: BookingAnnouncementDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<BookingAnnouncementDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return toDto(await runAnnouncement(() => this.operations.read(principal)));
  }

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'announceBooking' })
  @ApiOkResponse({ type: BookingAnnouncementDto })
  @Header('Cache-Control', 'no-store')
  async announce(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<BookingAnnouncementDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return toDto(
      await runAnnouncement(() => this.operations.announce(principal)),
    );
  }
}
