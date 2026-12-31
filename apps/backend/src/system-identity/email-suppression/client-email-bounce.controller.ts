import {
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpException,
  HttpStatus,
  Inject,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProperty,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../authentication/bearer-principal';
import {
  EmailBounceAccessDeniedError,
  EmailBounceClientNotFoundError,
  EmailProviderUnavailableError,
  type ClientEmailBounce,
  type ClientEmailBounces,
} from './bounced-client-email';

export const clientEmailBounces = Symbol('clientEmailBounces');

export class ClientEmailBounceDto {
  @ApiProperty({ format: 'uuid' })
  clientId!: string;

  @ApiProperty({ format: 'email' })
  email!: string;

  @ApiProperty({
    type: String,
    nullable: true,
    format: 'date-time',
    description:
      'When an email to this address bounced and we stopped sending to it; null while we send. A complaint is not a bounce',
  })
  bouncedAt!: Date | null;
}

const problems = [
  [EmailBounceAccessDeniedError, 'client_access_denied', HttpStatus.FORBIDDEN],
  [EmailBounceClientNotFoundError, 'client_not_found', HttpStatus.NOT_FOUND],
  [
    EmailProviderUnavailableError,
    'email_provider_unavailable',
    HttpStatus.SERVICE_UNAVAILABLE,
  ],
] as const;

const answer = async (
  work: Promise<ClientEmailBounce>,
): Promise<ClientEmailBounceDto> => {
  try {
    return await work;
  } catch (error) {
    const problem = problems.find(([type]) => error instanceof type);
    if (problem === undefined) throw error;
    throw new HttpException(
      { code: problem[1], detail: (error as Error).message || problem[1] },
      problem[2],
    );
  }
};

// V09-6: the address of any Client, active or not. It is personal data, so
// every response is `no-store` (ADR-0063).
@Controller({ path: 'administrator/clients', version: '1' })
@ApiBearerAuth()
export class ClientEmailBounceController {
  constructor(
    @Inject(clientEmailBounces)
    private readonly bounces: ClientEmailBounces,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  @Get(':clientId/email-bounce')
  @ApiOperation({ operationId: 'getClientEmailBounce' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: ClientEmailBounceDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<ClientEmailBounceDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return answer(this.bounces.read({ clientId }, principal));
  }

  @Post(':clientId/email-bounce/allowance')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'allowClientBouncedEmail' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: ClientEmailBounceDto })
  @Header('Cache-Control', 'no-store')
  async allow(
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<ClientEmailBounceDto> {
    const principal = await authenticateBearer(
      this.principalResolver,
      authorization,
    );
    return answer(this.bounces.allow({ clientId }, principal));
  }
}
