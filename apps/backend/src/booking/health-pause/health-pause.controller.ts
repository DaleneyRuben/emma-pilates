import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiHeader,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { requireIdempotencyKey } from '../../http/idempotency-key';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { parsed, requireId } from '../administration/administration-http';
import { HealthPauseError } from './health-pause-errors';
import {
  toClientHealthPausesDto,
  toHealthPausePreviewDto,
} from './health-pause-transport';
import {
  ChangeHealthPauseDto,
  ClientHealthPausesDto,
  EndHealthPauseDto,
  GrantHealthPauseDto,
  HealthPauseDatesDto,
  HealthPauseIdDto,
  HealthPausePreviewDto,
  PreviewHealthPauseChangeDto,
  changeHealthPauseSchema,
  endHealthPauseSchema,
  grantHealthPauseSchema,
  healthPauseDatesSchema,
  previewHealthPauseSchema,
} from './health-pause.dto';
import type { HealthPauses } from './health-pauses';

export const healthPauses = Symbol('healthPauses');

const wrongBody = 'Invalid health pause';

const run = async <Result>(work: () => Promise<Result>): Promise<Result> => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof HealthPauseError) {
      throw new HttpException(
        { code: error.code, detail: error.message },
        error.status,
      );
    }
    throw error;
  }
};

// The pause for health of 1.7.0: the Administrator and the Coordinator only.
// It is health data, so nothing is cached (ADR-0063).
@Controller({ path: 'administrator', version: '1' })
@ApiBearerAuth()
export class HealthPausesController {
  constructor(
    @Inject(healthPauses) private readonly pauses: HealthPauses,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get('clients/:clientId/health-pauses')
  @ApiOperation({ operationId: 'listClientHealthPauses' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: ClientHealthPausesDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<ClientHealthPausesDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const principal = await this.authenticate(authorization);
    return toClientHealthPausesDto(
      await run(() => this.pauses.list({ clientId: id }, principal)),
    );
  }

  @Post('clients/:clientId/health-pauses/preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'previewHealthPause' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiBody({ type: HealthPauseDatesDto })
  @ApiOkResponse({ type: HealthPausePreviewDto })
  @Header('Cache-Control', 'no-store')
  async previewGrant(
    @Param('clientId') clientId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<HealthPausePreviewDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const dates = parsed(healthPauseDatesSchema.safeParse(body), wrongBody);
    const principal = await this.authenticate(authorization);
    return toHealthPausePreviewDto(
      await run(() =>
        this.pauses.previewGrant({ clientId: id, ...dates }, principal),
      ),
    );
  }

  @Post('clients/:clientId/health-pauses')
  @ApiOperation({ operationId: 'grantHealthPause' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiBody({ type: GrantHealthPauseDto })
  @ApiCreatedResponse({ type: HealthPauseIdDto })
  @Header('Cache-Control', 'no-store')
  async grant(
    @Param('clientId') clientId: string,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<HealthPauseIdDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const requestKey = requireIdempotencyKey(idempotencyKey);
    const command = parsed(grantHealthPauseSchema.safeParse(body), wrongBody);
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.pauses.grant(
        {
          clientId: id,
          startsOn: command.startsOn,
          endsOn: command.endsOn,
          note: command.note ?? null,
          requestKey,
        },
        principal,
      ),
    );
  }

  @Post('health-pauses/:healthPauseId/preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'previewHealthPauseChange' })
  @ApiParam({ name: 'healthPauseId', format: 'uuid' })
  @ApiBody({ type: PreviewHealthPauseChangeDto })
  @ApiOkResponse({ type: HealthPausePreviewDto })
  @Header('Cache-Control', 'no-store')
  async previewChange(
    @Param('healthPauseId') healthPauseId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<HealthPausePreviewDto> {
    const id = requireId(healthPauseId, 'Invalid health pause identifier');
    const command = parsed(previewHealthPauseSchema.safeParse(body), wrongBody);
    const principal = await this.authenticate(authorization);
    return toHealthPausePreviewDto(
      await run(() =>
        'end' in command
          ? this.pauses.previewEnd({ id }, principal)
          : this.pauses.previewChange({ id, ...command }, principal),
      ),
    );
  }

  @Put('health-pauses/:healthPauseId')
  @ApiOperation({ operationId: 'changeHealthPause' })
  @ApiParam({ name: 'healthPauseId', format: 'uuid' })
  @ApiBody({ type: ChangeHealthPauseDto })
  @ApiOkResponse({ type: HealthPauseIdDto })
  @Header('Cache-Control', 'no-store')
  async change(
    @Param('healthPauseId') healthPauseId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<HealthPauseIdDto> {
    const id = requireId(healthPauseId, 'Invalid health pause identifier');
    const command = parsed(changeHealthPauseSchema.safeParse(body), wrongBody);
    const principal = await this.authenticate(authorization);
    return run(() => this.pauses.change({ id, ...command }, principal));
  }

  @Post('health-pauses/:healthPauseId/end')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    operationId: 'endHealthPause',
    description: 'Yesterday was the last day; not started yet, it is removed',
  })
  @ApiParam({ name: 'healthPauseId', format: 'uuid' })
  @ApiBody({ type: EndHealthPauseDto })
  @ApiOkResponse({ type: HealthPauseIdDto })
  @Header('Cache-Control', 'no-store')
  async end(
    @Param('healthPauseId') healthPauseId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<HealthPauseIdDto> {
    const id = requireId(healthPauseId, 'Invalid health pause identifier');
    const { version } = parsed(endHealthPauseSchema.safeParse(body), wrongBody);
    const principal = await this.authenticate(authorization);
    return run(() => this.pauses.end({ id, version }, principal));
  }

  @Delete('health-pauses/:healthPauseId/note')
  @ApiOperation({
    operationId: 'eraseHealthPauseNote',
    description:
      'The Administrator only, also once the pause ended or was removed; its dates stay. Repeating it does nothing (1.7.0)',
  })
  @ApiParam({ name: 'healthPauseId', format: 'uuid' })
  @ApiOkResponse({ type: HealthPauseIdDto })
  @Header('Cache-Control', 'no-store')
  async eraseNote(
    @Param('healthPauseId') healthPauseId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<HealthPauseIdDto> {
    const id = requireId(healthPauseId, 'Invalid health pause identifier');
    const principal = await this.authenticate(authorization);
    return run(() => this.pauses.eraseNote({ id }, principal));
  }
}
