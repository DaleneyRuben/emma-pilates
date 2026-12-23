import {
  Body,
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Get,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiNoContentResponse,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../system-identity/authentication/resolve-authenticated-principal';
import {
  ClassHistoryEntryDto,
  CreatedBookingDto,
  CreateBookingDto,
  parseAvailabilityQuery,
  parseCreateBooking,
  parseRescheduleBooking,
  parseUuid,
  SessionAvailabilityDto,
} from './booking.dto';
import {
  cancelBookingCommand,
  classHistory,
  createBookingCommand,
  invalidRequest,
  joinWaitlistCommand,
  rescheduleBookingCommand,
  rethrowAsProblem,
  sessionAvailability,
  type CancellationCommandHandler,
  type ClassHistoryHandler,
  parseClassHistoryQuery,
  type CommandHandler,
  type RescheduleCommandHandler,
} from './booking-controller-support';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../system-identity/authentication/bearer-principal';
import type { SessionAvailabilityHandler } from './session-availability';

@Controller({ path: 'sessions', version: '1' })
@ApiBearerAuth()
export class BookingController {
  constructor(
    @Inject(createBookingCommand)
    private readonly createBookingHandler: CommandHandler,
    @Inject(joinWaitlistCommand)
    private readonly joinWaitlistHandler: CommandHandler,
    @Inject(sessionAvailability)
    private readonly listAvailability: SessionAvailabilityHandler,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'listSessionAvailability' })
  @ApiQuery({ name: 'branchId', required: true, format: 'uuid' })
  @ApiQuery({ name: 'from', required: true, format: 'date-time' })
  @ApiQuery({ name: 'until', required: true, format: 'date-time' })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  @ApiQuery({
    name: 'includeCancelled',
    required: false,
    type: Boolean,
    description:
      'FIX-052: Staff also get the cancelled classes, with their cause; ignored for a Client',
  })
  @ApiQuery({
    name: 'includeAttendees',
    required: false,
    type: Boolean,
    description:
      'E7: Staff also get who is coming, by initials only; ignored for a Client',
  })
  @ApiOkResponse({ type: SessionAvailabilityDto, isArray: true })
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<SessionAvailabilityDto[]> {
    const principal = await this.authenticate(authorization);
    const parsed = parseAvailabilityQuery(query);
    if (parsed === null)
      throw invalidRequest('Invalid Session availability query');
    if (principal.identity.kind !== 'client') {
      return this.listAvailability(parsed);
    }
    return this.listAvailability({
      branchId: parsed.branchId,
      from: parsed.from,
      until: parsed.until,
      limit: parsed.limit,
      forClient: true,
    });
  }

  @Post(':sessionId/bookings')
  @ApiOperation({ operationId: 'createBooking' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  @ApiHeader({
    name: 'idempotency-key',
    required: true,
    schema: { format: 'uuid' },
  })
  @ApiCreatedResponse({ type: CreatedBookingDto })
  async create(
    @Param('sessionId') sessionId: string,
    @Headers('authorization') authorization: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: CreateBookingDto,
  ): Promise<CreatedBookingDto> {
    return this.execute(
      this.createBookingHandler,
      sessionId,
      authorization,
      idempotencyKey,
      body,
    );
  }

  @Post(':sessionId/waitlist-entries')
  @ApiOperation({ operationId: 'joinSessionWaitlist' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  @ApiHeader({
    name: 'idempotency-key',
    required: true,
    schema: { format: 'uuid' },
  })
  @ApiCreatedResponse({ type: CreatedBookingDto })
  async joinWaitlist(
    @Param('sessionId') sessionId: string,
    @Headers('authorization') authorization: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: CreateBookingDto,
  ): Promise<CreatedBookingDto> {
    return this.execute(
      this.joinWaitlistHandler,
      sessionId,
      authorization,
      idempotencyKey,
      body,
    );
  }

  private async execute(
    handler: CommandHandler,
    sessionId: string,
    authorization: string | undefined,
    idempotencyKey: string | undefined,
    body: unknown,
  ): Promise<CreatedBookingDto> {
    const parsed = parseCreateBooking(body);
    if (parsed === null) throw invalidRequest('Invalid Booking request');
    const parsedSessionId = parseUuid(sessionId);
    if (parsedSessionId === null)
      throw invalidRequest('Invalid Session identifier');
    const parsedIdempotencyKey = parseUuid(idempotencyKey);
    if (parsedIdempotencyKey === null)
      throw invalidRequest('Idempotency-Key must be a UUID');
    const principal = await this.authenticate(authorization);

    try {
      return await handler(
        { sessionId: parsedSessionId, ...parsed },
        principal,
        parsedIdempotencyKey,
      );
    } catch (error) {
      return rethrowAsProblem(error);
    }
  }

  private authenticate(
    authorization: string | undefined,
  ): Promise<AuthenticatedPrincipal> {
    return authenticateBearer(this.principalResolver, authorization);
  }
}

@Controller({ path: 'bookings', version: '1' })
@ApiBearerAuth()
export class BookingCancellationController {
  constructor(
    @Inject(cancelBookingCommand)
    private readonly cancelBookingHandler: CancellationCommandHandler,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Delete(':bookingId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'cancelBooking' })
  @ApiParam({ name: 'bookingId', format: 'uuid' })
  @ApiNoContentResponse()
  async cancel(
    @Param('bookingId') bookingId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    await this.cancelBooking(bookingId, authorization, false);
  }

  // Staff usability 3.2: staff cancel inside the Cancellation Window like the
  // Client, spending the class, once the app has said so. DELETE keeps
  // refusing staff there, so an older build never spends a class unasked.
  @Post(':bookingId/late-cancellation')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'cancelBookingLate' })
  @ApiParam({ name: 'bookingId', format: 'uuid' })
  @ApiNoContentResponse()
  async cancelLate(
    @Param('bookingId') bookingId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    await this.cancelBooking(bookingId, authorization, true);
  }

  private async cancelBooking(
    bookingId: string,
    authorization: string | undefined,
    acceptsSpentClass: boolean,
  ): Promise<void> {
    const parsedBookingId = parseUuid(bookingId);
    if (parsedBookingId === null) {
      throw invalidRequest('Invalid Booking identifier');
    }

    const principal = await this.authenticate(authorization);

    try {
      await this.cancelBookingHandler(
        { bookingId: parsedBookingId, acceptsSpentClass },
        principal,
      );
    } catch (error) {
      return rethrowAsProblem(error);
    }
  }

  private authenticate(
    authorization: string | undefined,
  ): Promise<AuthenticatedPrincipal> {
    return authenticateBearer(this.principalResolver, authorization);
  }
}

@Controller({ path: 'bookings', version: '1' })
@ApiBearerAuth()
export class BookingRescheduleController {
  constructor(
    @Inject(rescheduleBookingCommand)
    private readonly rescheduleBookingHandler: RescheduleCommandHandler,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Post(':bookingId/reschedule')
  @ApiOperation({ operationId: 'rescheduleBooking' })
  @ApiParam({ name: 'bookingId', format: 'uuid' })
  @ApiCreatedResponse({ type: CreatedBookingDto })
  async reschedule(
    @Param('bookingId') bookingId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<CreatedBookingDto> {
    const parsedBookingId = parseUuid(bookingId);
    const parsed = parseRescheduleBooking(body);
    if (parsedBookingId === null || parsed === null) {
      throw invalidRequest('Invalid Reschedule request');
    }

    const principal = await this.authenticate(authorization);

    try {
      return await this.rescheduleBookingHandler(
        { bookingId: parsedBookingId, targetSessionId: parsed.targetSessionId },
        principal,
      );
    } catch (error) {
      return rethrowAsProblem(error);
    }
  }

  private authenticate(
    authorization: string | undefined,
  ): Promise<AuthenticatedPrincipal> {
    return authenticateBearer(this.principalResolver, authorization);
  }
}

@Controller({ path: 'bookings', version: '1' })
@ApiBearerAuth()
export class ClassHistoryController {
  constructor(
    @Inject(classHistory)
    private readonly listClassHistory: ClassHistoryHandler,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get('history')
  @ApiOperation({ operationId: 'listClassHistory' })
  @ApiQuery({
    name: 'includeAbsences',
    required: false,
    type: Boolean,
    description:
      'Item 11: also the classes she did not attend (outcome absent); older apps leave it out and get attended classes only',
  })
  @ApiOkResponse({ type: ClassHistoryEntryDto, isArray: true })
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown = {},
  ): Promise<ClassHistoryEntryDto[]> {
    const principal = await this.authenticate(authorization);
    const parsed = parseClassHistoryQuery(query);
    if (parsed === null) throw invalidRequest('Invalid class history query');
    try {
      return await this.listClassHistory(principal, parsed);
    } catch (error) {
      return rethrowAsProblem(error);
    }
  }

  private authenticate(
    authorization: string | undefined,
  ): Promise<AuthenticatedPrincipal> {
    return authenticateBearer(this.principalResolver, authorization);
  }
}
