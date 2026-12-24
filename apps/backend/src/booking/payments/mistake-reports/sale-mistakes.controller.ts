import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  Param,
  Put,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../../system-identity/authentication/bearer-principal';
import { requireId, run } from '../../administration/administration-http';
import type { SaleMistakes } from './prisma-sale-mistakes';

export const saleMistakes = Symbol('saleMistakes');

export class SaleMistakeDto {
  @ApiProperty() reason!: string;
  @ApiProperty({ format: 'date-time' }) reportedAt!: Date;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'The Staff Member who recorded the sale (BG-12)',
  })
  soldByName?: string | null;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'The Staff Member who reported the mistake (BG-12)',
  })
  reportedByName?: string | null;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'The Branch that collected a sale in cash; null for a transfer',
  })
  branchName?: string | null;
}

export class SaleMistakeStateDto {
  @ApiProperty({
    type: SaleMistakeDto,
    nullable: true,
    description: '«Avisaste a administración el <fecha>», or null',
  })
  report!: SaleMistakeDto | null;
}

export class ReportSaleMistakeDto {
  @ApiProperty({ minLength: 1, maxLength: 500 }) reason!: string;
}

// Staff usability 3.7 (owner, 2026-12-05): «¿Te equivocaste? Avisar a
// administración» on a sale. A second report keeps the first.
@Controller({ path: 'assistant/payments', version: '1' })
@ApiBearerAuth()
export class SaleMistakesController {
  constructor(
    @Inject(saleMistakes) private readonly mistakes: SaleMistakes,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get(':paymentId/mistake-report')
  @ApiOperation({ operationId: 'readSaleMistakeReport' })
  @ApiParam({ name: 'paymentId', format: 'uuid' })
  @ApiOkResponse({ type: SaleMistakeStateDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Param('paymentId') paymentId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<SaleMistakeStateDto> {
    const id = requireId(paymentId, 'Invalid Payment identifier');
    const principal = await this.authenticate(authorization);
    return { report: await run(() => this.mistakes.read(id, principal)) };
  }

  @Put(':paymentId/mistake-report')
  @ApiOperation({ operationId: 'reportSaleMistake' })
  @ApiParam({ name: 'paymentId', format: 'uuid' })
  @ApiBody({ type: ReportSaleMistakeDto })
  @ApiOkResponse({ type: SaleMistakeDto })
  async report(
    @Param('paymentId') paymentId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<SaleMistakeDto> {
    const id = requireId(paymentId, 'Invalid Payment identifier');
    const principal = await this.authenticate(authorization);
    const reason =
      typeof body === 'object' && body !== null
        ? (body as { reason?: unknown }).reason
        : undefined;
    return run(() => this.mistakes.report(id, reason, principal));
  }
}
