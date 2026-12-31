import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  Query,
  Res,
} from '@nestjs/common';
import type { Response } from 'express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiNoContentResponse,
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
import { StaffEmailBudget } from '../../system-identity/staff-email-budget/staff-email-budget.guard';
import {
  type StaffDirectoryPage,
  type StaffDirectoryQuery,
  type StaffMemberRecord,
  type StaffRoleName,
} from './staff-management';
import { invalidRequest, run } from './staff-management-problems';
import type { changeStaffContact } from './staff-contact';
import type { createStaffMember } from './staff-management';
import {
  ChangeStaffBranchesDto,
  ChangeStaffContactDto,
  ChangeStaffRoleDto,
  CorrectStaffEmailDto,
  CreateStaffMemberDto,
  parseChangeStaffBranches,
  parseChangeStaffContact,
  parseChangeStaffRole,
  parseCorrectStaffEmail,
  parseCreateStaffMember,
  parseStaffDirectoryQuery,
  parseStaffMemberId,
  StaffMemberDto,
  StaffMemberPageDto,
} from './staff-management.dto';

export const staffManagementOperations = Symbol('staffManagementOperations');

type Principal = AuthenticatedPrincipal;

export type StaffManagementOperations = {
  list: (
    query: StaffDirectoryQuery,
    principal: Principal,
  ) => Promise<StaffDirectoryPage>;
  read: (
    command: { staffMemberId: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  create: (
    command: Parameters<typeof createStaffMember>[0],
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  resendActivation: (
    command: { staffMemberId: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  changeRole: (
    command: {
      staffMemberId: string;
      role: StaffRoleName;
      branchIds?: string[];
    },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  changeBranches: (
    command: { staffMemberId: string; branchIds: string[] },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  deactivate: (
    command: { staffMemberId: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  correctEmail: (
    command: { staffMemberId: string; email: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  cancelInvitation: (
    command: { staffMemberId: string },
    principal: Principal,
  ) => Promise<void>;
  changeContact: (
    command: Parameters<typeof changeStaffContact>[0],
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  requestEmailChange: (
    command: { staffMemberId: string; email: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  resendEmailChange: (
    command: { staffMemberId: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
  cancelEmailChange: (
    command: { staffMemberId: string },
    principal: Principal,
  ) => Promise<StaffMemberRecord>;
};

export const requireStaffMemberId = (value: string): string => {
  const id = parseStaffMemberId(value);
  if (id === null) throw invalidRequest('Invalid Staff Member identifier');
  return id;
};

// Administrator staff management (IDN-007): staff data is personal, so every
// response is `no-store` (ADR-0063).
@Controller({ path: 'administrator/staff-members', version: '1' })
@ApiBearerAuth()
export class AdministratorStaffMembersController {
  constructor(
    @Inject(staffManagementOperations)
    private readonly operations: StaffManagementOperations,
    @Inject(authenticatedPrincipalResolver)
    private readonly principalResolver: PrincipalResolver,
  ) {}

  private authenticate(authorization: string | undefined) {
    return authenticateBearer(this.principalResolver, authorization);
  }

  @Get()
  @ApiOperation({ operationId: 'listStaffMembers' })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiQuery({
    name: 'role',
    required: false,
    enum: [
      'trainer',
      'nutritionist',
      'assistant',
      'administrator',
      'coordinator',
    ],
  })
  @ApiQuery({ name: 'branchId', required: false, schema: { format: 'uuid' } })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['pending', 'active', 'deactivated'],
  })
  @ApiOkResponse({ type: StaffMemberPageDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: Record<string, unknown>,
  ): Promise<StaffMemberPageDto> {
    const parsed = parseStaffDirectoryQuery(query);
    if (parsed === null) throw invalidRequest('Invalid Staff Member filters');
    const principal = await this.authenticate(authorization);
    return run(() => this.operations.list(parsed, principal));
  }

  @Post()
  @ApiOperation({ operationId: 'createStaffMember' })
  @StaffEmailBudget('activation')
  @ApiBody({ type: CreateStaffMemberDto })
  @ApiCreatedResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async create(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StaffMemberDto> {
    const parsed = parseCreateStaffMember(body);
    if (parsed === null) throw invalidRequest('Invalid Staff Member');
    const principal = await this.authenticate(authorization);
    return run(() => this.operations.create(parsed, principal), response);
  }

  @Get(':staffMemberId')
  @ApiOperation({ operationId: 'getStaffMember' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const principal = await this.authenticate(authorization);
    return run(() => this.operations.read({ staffMemberId: id }, principal));
  }

  @Post(':staffMemberId/activation-link')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'resendStaffMemberActivation' })
  @StaffEmailBudget('activation')
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async resend(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const principal = await this.authenticate(authorization);
    return run(
      () => this.operations.resendActivation({ staffMemberId: id }, principal),
      response,
    );
  }

  @Post(':staffMemberId/email-corrections')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'correctStaffMemberEmail' })
  @StaffEmailBudget('activation')
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiBody({ type: CorrectStaffEmailDto })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async correctEmail(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const parsed = parseCorrectStaffEmail(body);
    if (parsed === null) throw invalidRequest('A valid email is required');
    const principal = await this.authenticate(authorization);
    return run(
      () =>
        this.operations.correctEmail(
          { staffMemberId: id, email: parsed.email },
          principal,
        ),
      response,
    );
  }

  @Post(':staffMemberId/invitation-cancellation')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'cancelStaffMemberInvitation' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async cancelInvitation(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireStaffMemberId(staffMemberId);
    const principal = await this.authenticate(authorization);
    await run(() =>
      this.operations.cancelInvitation({ staffMemberId: id }, principal),
    );
  }

  @Put(':staffMemberId/role')
  @ApiOperation({ operationId: 'changeStaffMemberRole' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiBody({ type: ChangeStaffRoleDto })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async changeRole(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const parsed = parseChangeStaffRole(body);
    if (parsed === null) throw invalidRequest('Invalid Role change');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.changeRole({ staffMemberId: id, ...parsed }, principal),
    );
  }

  @Put(':staffMemberId/contact')
  @ApiOperation({ operationId: 'changeStaffMemberContact' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiBody({ type: ChangeStaffContactDto })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async changeContact(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const parsed = parseChangeStaffContact(body);
    if (parsed === null) throw invalidRequest('Invalid Staff Member contact');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.changeContact(
        { staffMemberId: id, ...parsed },
        principal,
      ),
    );
  }

  @Put(':staffMemberId/branches')
  @ApiOperation({ operationId: 'changeStaffMemberBranches' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiBody({ type: ChangeStaffBranchesDto })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async changeBranches(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const parsed = parseChangeStaffBranches(body);
    if (parsed === null) throw invalidRequest('Invalid Branch assignment');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.changeBranches(
        { staffMemberId: id, ...parsed },
        principal,
      ),
    );
  }

  @Post(':staffMemberId/deactivation')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'deactivateStaffMember' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiOkResponse({ type: StaffMemberDto })
  @Header('Cache-Control', 'no-store')
  async deactivate(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StaffMemberDto> {
    const id = requireStaffMemberId(staffMemberId);
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.deactivate({ staffMemberId: id }, principal),
    );
  }
}
