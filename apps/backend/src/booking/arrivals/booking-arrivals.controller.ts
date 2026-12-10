import {
  Controller,
  Delete,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { requireId, run } from '../administration/administration-http';
import type { BookingArrivals } from './prisma-booking-arrivals';

export const bookingArrivals = Symbol('bookingArrivals');

export class BookingArrivalDto {
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  arrivedAt!: Date | null;
}

// Staff usability 3.1 (owner, 2026-12-05): the Assistant's «Llegó» for a
// booked Client, at the front desk of her Branch, on the class's day. A second
// mark or an undo of nothing changes nothing.
@Controller({ path: 'assistant/bookings', version: '1' })
@ApiBearerAuth()
export class BookingArrivalsController {
  constructor(
    @Inject(bookingArrivals)
    private readonly arrivals: BookingArrivals,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Put(':bookingId/arrival')
  @ApiOperation({ operationId: 'recordBookingArrival' })
  @ApiParam({ name: 'bookingId', format: 'uuid' })
  @ApiOkResponse({ type: BookingArrivalDto })
  async record(
    @Param('bookingId') bookingId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<BookingArrivalDto> {
    const id = requireId(bookingId, 'Invalid Booking identifier');
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return run(() => this.arrivals.change(id, 'record', principal));
  }

  @Delete(':bookingId/arrival')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'undoBookingArrival' })
  @ApiParam({ name: 'bookingId', format: 'uuid' })
  @ApiNoContentResponse()
  async undo(
    @Param('bookingId') bookingId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(bookingId, 'Invalid Booking identifier');
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    await run(() => this.arrivals.change(id, 'undo', principal));
  }
}
