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
  ApiPropertyOptional,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import {
  authenticateBearer,
  type PrincipalResolver,
} from '../../system-identity/authentication/bearer-principal';
import { requireId, run } from '../administration/administration-http';
import {
  contactOutcomes,
  type ClientContacts,
  type ContactOutcome,
} from './client-contacts';

export const clientContacts = Symbol('clientContacts');

export class LoggedClientContactDto {
  @ApiProperty({ format: 'uuid' }) contactId!: string;
  @ApiProperty({ enum: contactOutcomes }) outcome!: ContactOutcome;
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty({ format: 'date-time' }) contactedAt!: Date;
  @ApiProperty({ type: String, nullable: true }) contactedByName!:
    string | null;
}

export class LoggedClientContactListDto {
  @ApiProperty({ type: LoggedClientContactDto, isArray: true })
  items!: LoggedClientContactDto[];
}

export class LogClientContactDto {
  @ApiProperty({ enum: contactOutcomes }) outcome!: ContactOutcome;
  @ApiPropertyOptional({ maxLength: 500, nullable: true }) note?: string | null;
  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'The «Para contactar» alert it answers; omit from her file',
  })
  contactAlertId?: string | null;
}

const fields = (body: unknown): Record<string, unknown> =>
  typeof body === 'object' && body !== null
    ? (body as Record<string, unknown>)
    : {};

// Staff usability 4.1/4.2 (owner, 2026-12-09): the contacts the
// Administrator and the Coordinator log by hand, and their history.
// Personal data, so nothing is cached (ADR-0063).
@Controller({ path: 'administrator/clients', version: '1' })
@ApiBearerAuth()
export class ClientContactsController {
  constructor(
    @Inject(clientContacts) private readonly contacts: ClientContacts,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get(':clientId/contacts')
  @ApiOperation({ operationId: 'listClientContacts' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiOkResponse({ type: LoggedClientContactListDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Param('clientId') clientId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<LoggedClientContactListDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const principal = await this.authenticate(authorization);
    return { items: await run(() => this.contacts.list(id, principal)) };
  }

  @Post(':clientId/contacts')
  @ApiOperation({ operationId: 'logClientContact' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiBody({ type: LogClientContactDto })
  @ApiCreatedResponse({ type: LoggedClientContactDto })
  @Header('Cache-Control', 'no-store')
  async log(
    @Param('clientId') clientId: string,
    @Body() body: unknown,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<LoggedClientContactDto> {
    const id = requireId(clientId, 'Invalid Client identifier');
    const principal = await this.authenticate(authorization);
    return run(() => this.contacts.log(id, fields(body), principal));
  }

  @Delete(':clientId/contacts/:contactId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'undoClientContact' })
  @ApiParam({ name: 'clientId', format: 'uuid' })
  @ApiParam({ name: 'contactId', format: 'uuid' })
  @ApiNoContentResponse()
  async undo(
    @Param('clientId') clientId: string,
    @Param('contactId') contactId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const client = requireId(clientId, 'Invalid Client identifier');
    const contact = requireId(contactId, 'Invalid contact identifier');
    const principal = await this.authenticate(authorization);
    await run(() => this.contacts.undo(client, contact, principal));
  }
}
