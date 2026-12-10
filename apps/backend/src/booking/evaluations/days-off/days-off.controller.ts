import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../../system-identity/authentication/bearer-principal';
import { requireId, run } from '../../administration/administration-http';
import type { DayOffView, DaysOff } from './prisma-days-off';

export const daysOff = Symbol('daysOff');

const states = ['pending', 'approved', 'rejected'] as const;

export class DayOffDto {
  @ApiProperty({ format: 'uuid' }) dayOffId!: string;
  @ApiProperty({ format: 'uuid' }) nutritionistStaffMemberId!: string;
  @ApiProperty() nutritionistName!: string;
  @ApiProperty({ format: 'date', example: '2026-12-14' }) startsOn!: string;
  @ApiProperty({ format: 'date', example: '2026-12-16' }) endsOn!: string;
  @ApiProperty() reason!: string;
  @ApiProperty({
    enum: states,
    description: '«Pendiente», «Aprobado», or rejected with its reason',
  })
  state!: (typeof states)[number];
  @ApiProperty({
    minimum: 0,
    description: 'Her booked Evaluations still to come on those days',
  })
  bookedEvaluations!: number;
  @ApiProperty({ type: String, nullable: true }) rejectionReason!:
    string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  decidedAt!: Date | null;
}

export class DayOffListDto {
  @ApiProperty({ type: DayOffDto, isArray: true }) items!: DayOffDto[];
}

export class RequestDayOffDto {
  @ApiProperty({ format: 'date' }) startsOn!: string;
  @ApiProperty({ format: 'date' }) endsOn!: string;
  @ApiProperty({ minLength: 1, maxLength: 200 }) reason!: string;
}

export class RejectDayOffDto {
  @ApiProperty({ minLength: 1, maxLength: 300 }) reason!: string;
}

const civil = (date: Date): string => date.toISOString().slice(0, 10);
const toDto = (view: DayOffView): DayOffDto => ({
  ...view,
  startsOn: civil(view.startsOn),
  endsOn: civil(view.endsOn),
});
const fields = (body: unknown): Record<string, unknown> =>
  typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)
    : {};

abstract class DaysOffHttp {
  constructor(
    protected readonly daysOff: DaysOff,
    private readonly principalResolver: PrincipalResolver,
  ) {}

  protected authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }
}

// Staff usability 2.1 (owner, 2026-12-05/09): the Nutritionist's «Días
// libres». Days without Evaluations are approved at once.
@Controller({ path: 'nutritionist/days-off', version: '1' })
@ApiBearerAuth()
export class NutritionistDaysOffController extends DaysOffHttp {
  constructor(
    @Inject(daysOff) operations: DaysOff,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get()
  @ApiOperation({ operationId: 'listOwnDaysOff' })
  @ApiOkResponse({ type: DayOffListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<DayOffListDto> {
    const principal = await this.authenticate(authorization);
    const views = await run(() => this.daysOff.listOwn(principal));
    return { items: views.map(toDto) };
  }

  @Post()
  @ApiOperation({ operationId: 'requestDaysOff' })
  @ApiBody({ type: RequestDayOffDto })
  @ApiCreatedResponse({ type: DayOffDto })
  async request(
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<DayOffDto> {
    const principal = await this.authenticate(authorization);
    return toDto(
      await run(() => this.daysOff.request(fields(body), principal)),
    );
  }

  @Delete(':dayOffId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'withdrawDaysOff' })
  @ApiParam({ name: 'dayOffId', format: 'uuid' })
  @ApiNoContentResponse()
  async withdraw(
    @Param('dayOffId') dayOffId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(dayOffId, 'Invalid day off identifier');
    const principal = await this.authenticate(authorization);
    await run(() => this.daysOff.end(id, principal));
  }
}

// The Administrator's and the Coordinator's «Días libres por aprobar».
// Approving cancels her Evaluations on those days and tells each Client.
@Controller({ path: 'administrator/days-off', version: '1' })
@ApiBearerAuth()
export class DaysOffDecisionsController extends DaysOffHttp {
  constructor(
    @Inject(daysOff) operations: DaysOff,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get()
  @ApiOperation({ operationId: 'listDaysOff' })
  @ApiOkResponse({ type: DayOffListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<DayOffListDto> {
    const principal = await this.authenticate(authorization);
    const views = await run(() => this.daysOff.listForOperations(principal));
    return { items: views.map(toDto) };
  }

  @Post(':dayOffId/approve')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'approveDaysOff' })
  @ApiParam({ name: 'dayOffId', format: 'uuid' })
  @ApiNoContentResponse()
  async approve(
    @Param('dayOffId') dayOffId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(dayOffId, 'Invalid day off identifier');
    const principal = await this.authenticate(authorization);
    await run(() => this.daysOff.approve(id, principal));
  }

  @Post(':dayOffId/reject')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'rejectDaysOff' })
  @ApiParam({ name: 'dayOffId', format: 'uuid' })
  @ApiBody({ type: RejectDayOffDto })
  @ApiNoContentResponse()
  async reject(
    @Param('dayOffId') dayOffId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(dayOffId, 'Invalid day off identifier');
    const principal = await this.authenticate(authorization);
    await run(() => this.daysOff.reject(id, fields(body).reason, principal));
  }
}
