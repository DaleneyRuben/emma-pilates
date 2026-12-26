import {
  Body,
  Controller,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  Post,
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
import { StudioClosureError } from './studio-closure-errors';
import {
  CloseStudioDto,
  closeStudioSchema,
  StudioClosureDatesDto,
  studioClosureDatesSchema,
  StudioClosureDto,
  StudioClosurePreviewDto,
} from './studio-closure.dto';
import type { StudioClosures } from './studio-closures';

export const studioClosures = Symbol('studioClosures');

const wrongBody = 'Invalid studio closure';
const wrongBranch = 'Invalid Branch identifier';

const run = async <Result>(work: () => Promise<Result>): Promise<Result> => {
  try {
    return await work();
  } catch (error) {
    if (error instanceof StudioClosureError) {
      throw new HttpException(
        { code: error.code, detail: error.message },
        error.status,
      );
    }
    throw error;
  }
};

// «Cerrar días» (web idea 8, owner 2026-12-23): only the Administrator, to
// see what closing would do and to close.
@Controller({ path: 'administrator/branches/:branchId/closures', version: '1' })
@ApiBearerAuth()
export class StudioClosuresController {
  constructor(
    @Inject(studioClosures) private readonly closures: StudioClosures,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'previewStudioClosure' })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  @ApiBody({ type: StudioClosureDatesDto })
  @ApiOkResponse({ type: StudioClosurePreviewDto })
  @Header('Cache-Control', 'no-store')
  async preview(
    @Param('branchId') branchId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StudioClosurePreviewDto> {
    const id = requireId(branchId, wrongBranch);
    const dates = parsed(studioClosureDatesSchema.safeParse(body), wrongBody);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return run(() =>
      this.closures.preview({ branchId: id, ...dates }, principal),
    );
  }

  @Post()
  @ApiOperation({
    operationId: 'closeStudio',
    description: 'All or nothing, and it cannot be undone',
  })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiBody({ type: CloseStudioDto })
  @ApiCreatedResponse({ type: StudioClosureDto })
  @Header('Cache-Control', 'no-store')
  async close(
    @Param('branchId') branchId: string,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StudioClosureDto> {
    const id = requireId(branchId, wrongBranch);
    const requestKey = requireIdempotencyKey(idempotencyKey);
    const command = parsed(closeStudioSchema.safeParse(body), wrongBody);
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return run(() =>
      this.closures.close(
        {
          branchId: id,
          ...command,
          customReason: command.customReason ?? null,
          requestKey,
        },
        principal,
      ),
    );
  }
}
