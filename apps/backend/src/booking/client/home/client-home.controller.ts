import {
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../../system-identity/authentication/bearer-principal';
import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../../commands/create-booking';
import { denyNonClients } from '../deny-non-clients';
import { ClientHomeDto } from './client-home.dto';
import type { ClientHome } from './prisma-client-home';

export const clientHomeOperations = Symbol('clientHomeOperations');

export type ClientHomeOperations = {
  read: (clientId: string) => Promise<ClientHome>;
  markWelcomeSeen: (clientId: string) => Promise<void>;
  requestPresaleInterest: (clientId: string) => Promise<void>;
};

const clientIdOf = (principal: AuthenticatedPrincipal): string => {
  if (principal.identity.kind !== 'client') {
    throw new BookingAccessDeniedError();
  }
  return principal.identity.clientId;
};

const toDto = (home: ClientHome): ClientHomeDto => ({
  welcomeSeen: home.welcomeSeen,
  attendedThisWeek: home.attendedThisWeek,
  hasBooked: home.hasBooked,
  firstClass:
    home.firstClass === null
      ? null
      : {
          bookingId: home.firstClass.bookingId,
          startsAt: home.firstClass.startsAt.toISOString(),
        },
  presaleInterestRequested: home.presaleInterestRequested,
});

// Follow-up 332: Inicio's plan card and the one-time welcome screen. Personal
// data, so nothing is cached (ADR-0063).
@Controller({ path: 'clients/current', version: '1' })
@ApiBearerAuth()
export class ClientHomeController {
  constructor(
    @Inject(clientHomeOperations)
    private readonly operations: ClientHomeOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get('home')
  @ApiOperation({ operationId: 'getCurrentClientHome' })
  @ApiOkResponse({ type: ClientHomeDto })
  @Header('Cache-Control', 'no-store')
  async home(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<ClientHomeDto> {
    const principal = await this.authenticate(authorization);
    return toDto(
      await denyNonClients(() => this.operations.read(clientIdOf(principal))),
    );
  }

  @Post('welcome')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'markCurrentClientWelcomeSeen' })
  @ApiNoContentResponse()
  async welcome(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const principal = await this.authenticate(authorization);
    await denyNonClients(() =>
      this.operations.markWelcomeSeen(clientIdOf(principal)),
    );
  }

  // Follow-up 338b: «Avísame cuando empiece la preventa»; asking again is a
  // no-op.
  @Post('presale-interest')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'requestCurrentClientPresaleInterest' })
  @ApiNoContentResponse()
  async presaleInterest(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const principal = await this.authenticate(authorization);
    await denyNonClients(() =>
      this.operations.requestPresaleInterest(clientIdOf(principal)),
    );
  }
}
