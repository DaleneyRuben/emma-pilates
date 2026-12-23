import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpException,
  Inject,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { isCivilDate } from '../payments/freeze.dto';
import { run } from '../administration/administration-http';
import type {
  StudioSettingsOperations,
  StudioSettingsReadView,
} from './prisma-studio-settings';
import { StudioSettingsError } from './studio-settings';
import {
  OpeningMovesDto,
  parseUpdateStudioSettings,
  StudioRulesDto,
  StudioSettingsDto,
  UpdateStudioSettingsDto,
} from './studio-settings.dto';

export const studioSettingsOperations = Symbol('studioSettingsOperations');

const statuses = {
  studio_settings_version_conflict: 409,
  invalid_studio_setting: 400,
} as const;

const runSettings = <Result>(work: () => Promise<Result>): Promise<Result> =>
  run(async () => {
    try {
      return await work();
    } catch (error) {
      if (error instanceof StudioSettingsError) {
        throw new HttpException(
          { code: error.code, detail: error.message },
          statuses[error.code],
        );
      }
      throw error;
    }
  });

const toDto = (view: StudioSettingsReadView): StudioSettingsDto => ({
  ...view,
  updatedAt: view.updatedAt.toISOString(),
});

// «Reglas del estudio» (AW36, BKM-004): the Administrator reads every Studio
// Setting and edits the configurable subset; the Coordinator reads them
// without amounts (ADR-0108). Nothing here is cached.
@Controller({ path: 'administrator/studio-settings', version: '1' })
@ApiBearerAuth()
export class AdministratorStudioSettingsController {
  constructor(
    @Inject(studioSettingsOperations)
    private readonly operations: StudioSettingsOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'getStudioSettings' })
  @ApiOkResponse({ type: StudioSettingsDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StudioSettingsDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return toDto(await runSettings(() => this.operations.read(principal)));
  }

  @Get('opening-moves')
  @ApiOperation({ operationId: 'getOpeningMoves' })
  @ApiQuery({ name: 'openingDate', type: String, format: 'date' })
  @ApiOkResponse({ type: OpeningMovesDto })
  @Header('Cache-Control', 'no-store')
  async openingMoves(
    @Headers('authorization') authorization: string | undefined,
    @Query('openingDate') openingDate: unknown,
  ): Promise<OpeningMovesDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    if (typeof openingDate !== 'string' || !isCivilDate(openingDate)) {
      throw new BadRequestException({
        code: 'invalid_request',
        detail: 'Invalid Opening Date',
      });
    }
    return runSettings(() =>
      this.operations.openingMoves(openingDate, principal),
    );
  }

  @Put()
  @ApiOperation({ operationId: 'updateStudioSettings' })
  @ApiBody({ type: UpdateStudioSettingsDto })
  @ApiOkResponse({ type: StudioSettingsDto })
  @Header('Cache-Control', 'no-store')
  async update(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<StudioSettingsDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    const command = parseUpdateStudioSettings(body);
    if (command === null) {
      throw new BadRequestException({
        code: 'invalid_request',
        detail: 'Invalid Studio Settings',
      });
    }
    return toDto(
      await runSettings(() => this.operations.update(command, principal)),
    );
  }
}

// The client-facing rules, public so the apps read them before sign-in too.
// They change rarely, so a minute of caching lets a change on the web reach
// the apps without a build (ADR-0101).
@Controller({ path: 'studio-rules', version: '1' })
export class StudioRulesController {
  constructor(
    @Inject(studioSettingsOperations)
    private readonly operations: StudioSettingsOperations,
  ) {}

  @Get()
  @ApiOperation({ operationId: 'getStudioRules' })
  @ApiOkResponse({ type: StudioRulesDto })
  async rules(
    @Res({ passthrough: true }) response: Response,
  ): Promise<StudioRulesDto> {
    const rules = await this.operations.rules();
    // Whoever taps «Ya puedes reservar» must not be told it is closed.
    response.setHeader(
      'Cache-Control',
      rules.bookingOpen ? 'public, max-age=60' : 'no-store',
    );
    return rules;
  }
}

export const studioSettingsControllers = [
  AdministratorStudioSettingsController,
  StudioRulesController,
] as const;
