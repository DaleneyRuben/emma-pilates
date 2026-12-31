import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  Param,
  Patch,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { parsed, run } from '../administration/administration.controller';
import type { PlanPause } from '../health-pause/live-pauses';
import { ClassHistoryEntryDto, parseUuid } from '../booking.dto';
import type { ClassHistoryEntry } from '../class-history';
import type {
  AdministratorClientDetail,
  AdministratorClientPage,
  AdministratorClientRow,
  ClientDirectoryQuery,
} from './administrator-clients';
import {
  AdminClientDetailDto,
  ClientPlanPauseDto,
  AdminClientExportDto,
  AdminClientPageDto,
  clientDirectoryFilters,
  parseClientDirectoryExportQuery,
  parseClientDirectoryQuery,
  parseUpdateAdminClientProfile,
  UpdateAdminClientProfileDto,
} from './administrator-clients.dto';
import { toSubscriptionSummaryTransport } from '../client/client-subscription';

export const administratorClientOperations = Symbol(
  'administratorClientOperations',
);

export type AdministratorClientOperations = {
  list: (
    query: ClientDirectoryQuery,
    principal: AuthenticatedPrincipal,
  ) => Promise<AdministratorClientPage>;
  read: (
    command: { clientId: string },
    principal: AuthenticatedPrincipal,
  ) => Promise<AdministratorClientDetail>;
  /** Her past classes, those she missed too. */
  classHistory: (
    command: { clientId: string },
    principal: AuthenticatedPrincipal,
  ) => Promise<ClassHistoryEntry[]>;
  /** Every row the chip and search match; audited (FIX-065). */
  export: (
    query: Omit<ClientDirectoryQuery, 'page' | 'pageSize'>,
    principal: AuthenticatedPrincipal,
  ) => Promise<AdministratorClientRow[]>;
  /** Saves the correction and answers the refreshed detail. */
  updateProfile: (
    command: {
      clientId: string;
      name?: string;
      phone?: string | null;
      promotionsRefused?: boolean;
    },
    principal: AuthenticatedPrincipal,
  ) => Promise<AdministratorClientDetail>;
};

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const toPlanPauseDto = (pause: PlanPause | null): ClientPlanPauseDto | null =>
  pause === null
    ? null
    : {
        running: pause.running,
        startsOn: civil(pause.startsOn),
        endsOn: civil(pause.endsOn),
      };

const toPageDto = (page: AdministratorClientPage): AdminClientPageDto => ({
  ...page,
  items: page.items.map((item) => ({
    ...item,
    planEndsOn: item.planEndsOn === null ? null : civil(item.planEndsOn),
    planStartsOn: item.planStartsOn === null ? null : civil(item.planStartsOn),
    clientSince: civil(item.clientSince),
    lastClassOn: item.lastClassOn === null ? null : civil(item.lastClassOn),
    planPause: toPlanPauseDto(item.planPause),
    presaleRequestedAt: item.presaleRequestedAt?.toISOString() ?? null,
    // Only the CSV and her file say it.
    promotionsRefused: undefined,
  })),
});

const toDetailDto = (
  client: AdministratorClientDetail,
): AdminClientDetailDto => {
  const current = client.subscription.subscription;
  return {
    ...client,
    clientSince: civil(client.clientSince),
    planPause: toPlanPauseDto(client.planPause),
    subscription: {
      status: client.subscription.status,
      ...(client.subscription.startsLater === undefined
        ? {}
        : { startsLater: client.subscription.startsLater }),
      // Walkthrough n.º 60: the Plan bought after a Guest Pass.
      nextSubscription:
        client.subscription.nextSubscription == null
          ? null
          : toSubscriptionSummaryTransport(
              client.subscription.nextSubscription,
            ),
      founderRenewalDeadline: client.subscription.founderRenewalDeadline,
      freeze: client.subscription.freeze ?? null,
      canRequestFreeze: client.subscription.canRequestFreeze ?? false,
      subscription:
        current === null ? null : toSubscriptionSummaryTransport(current),
    },
  };
};

const requireClientId = (clientId: string): string => {
  const id = parseUuid(clientId);
  if (id === null) {
    throw new BadRequestException({
      code: 'invalid_request',
      detail: 'Invalid Client identifier',
    });
  }
  return id;
};

// WEB-004 (AW21/AW22): Client oversight for the Administrator and the
// Coordinator (ADR-0102), with IDN-009's profile correction. The responses
// carry personal data, so nothing is cached (ADR-0063).
@Controller({ path: 'administrator/clients', version: '1' })
@ApiBearerAuth()
export class AdministratorClientsController {
  constructor(
    @Inject(administratorClientOperations)
    private readonly operations: AdministratorClientOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get()
  @ApiOperation({ operationId: 'listAdminClients' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({
    name: 'q',
    required: false,
    description: 'Name, email, or phone fragment, accents and case ignored',
  })
  @ApiQuery({
    name: 'filter',
    required: false,
    enum: clientDirectoryFilters,
    description:
      'One chip of Clientas › Todas: the plan state, a live Fundadora place, a Plan ending within 3 days, or an active Plan with no class ahead',
  })
  @ApiOkResponse({ type: AdminClientPageDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<AdminClientPageDto> {
    const input = parsed(parseClientDirectoryQuery(query), 'Invalid filters');
    const principal = await this.authenticate(authorization);
    return toPageDto(await run(() => this.operations.list(input, principal)));
  }

  // FIX-065 (walkthrough finding 91): Clientas › «Exportar CSV». Declared
  // before `:clientId` so the word is never read as an identifier.
  @Get('export')
  @ApiOperation({
    operationId: 'exportAdminClients',
    description: 'Every Client the chip and search match; audited',
  })
  @ApiQuery({
    name: 'q',
    required: false,
    description: 'Name, email, or phone fragment, accents and case ignored',
  })
  @ApiQuery({
    name: 'filter',
    required: false,
    enum: clientDirectoryFilters,
    description: 'One chip of Clientas › Todas, as the list takes it',
  })
  @ApiOkResponse({ type: AdminClientExportDto })
  @Header('Cache-Control', 'no-store')
  async export(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<AdminClientExportDto> {
    const input = parsed(
      parseClientDirectoryExportQuery(query),
      'Invalid filters',
    );
    const principal = await this.authenticate(authorization);
    const rows = await run(() => this.operations.export(input, principal));
    return {
      items: rows.map((row) => ({
        id: row.id,
        name: row.name,
        subscriptionStatus: row.subscriptionStatus,
        email: row.email,
        phone: row.phone,
        clientSince: civil(row.clientSince),
        lastClassOn: row.lastClassOn === null ? null : civil(row.lastClassOn),
        presaleRequestedAt: row.presaleRequestedAt?.toISOString() ?? null,
        promotionsRefused: row.promotionsRefused,
      })),
    };
  }

  @Get(':clientId')
  @ApiOperation({ operationId: 'getAdminClient' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: AdminClientDetailDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<AdminClientDetailDto> {
    const id = requireClientId(clientId);
    const principal = await this.authenticate(authorization);
    return toDetailDto(
      await run(() => this.operations.read({ clientId: id }, principal)),
    );
  }

  // RW-clientas-ficha-reservas: «Asistió» and «Faltó». The Assistant's own read
  // lists attended classes only, and the Staff app keeps it.
  @Get(':clientId/class-history')
  @ApiOperation({
    operationId: 'listAdminClientClassHistory',
    description:
      'Her past classes with attendance taken, newest first: attended and absent',
  })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: ClassHistoryEntryDto, isArray: true })
  @Header('Cache-Control', 'no-store')
  async classHistory(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<ClassHistoryEntryDto[]> {
    const id = requireClientId(clientId);
    const principal = await this.authenticate(authorization);
    return run(() => this.operations.classHistory({ clientId: id }, principal));
  }

  // IDN-009: the Administrator and the Coordinator correct a Client's name
  // and phone (ADR-0102).
  @Patch(':clientId')
  @ApiOperation({ operationId: 'updateAdminClientProfile' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiBody({ type: UpdateAdminClientProfileDto })
  @ApiOkResponse({ type: AdminClientDetailDto })
  @Header('Cache-Control', 'no-store')
  async updateProfile(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<AdminClientDetailDto> {
    const id = requireClientId(clientId);
    const changes = parsed(
      parseUpdateAdminClientProfile(body),
      'Invalid profile correction',
    );
    const principal = await this.authenticate(authorization);
    return toDetailDto(
      await run(() =>
        this.operations.updateProfile({ clientId: id, ...changes }, principal),
      ),
    );
  }
}
