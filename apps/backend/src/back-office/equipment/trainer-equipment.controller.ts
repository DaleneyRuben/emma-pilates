import {
  Body,
  Controller,
  Get,
  Header,
  Headers,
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
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import type { PrincipalResolver } from '../../system-identity/authentication/bearer-principal';
import {
  BackOfficeController,
  backOfficeOperations,
  idempotencyHeader,
  optionalIdempotencyKey,
  parsed,
  requireId,
  run,
  type BackOfficeOperations,
} from '../back-office-http';
import {
  BranchEquipmentDto,
  EquipmentIssueDto,
  parseSessionIssueInput,
  SessionEquipmentDto,
  SessionEquipmentIssueInputDto,
} from './equipment.dto';

// S26: a Trainer reports a fault from a Session she leads (BKO-004).
@Controller({ path: 'trainer/sessions', version: '1' })
@ApiBearerAuth()
export class TrainerSessionEquipmentController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get(':sessionId/equipment')
  @ApiOperation({ operationId: 'listTrainerSessionEquipment' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  @ApiOkResponse({ type: SessionEquipmentDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Param('sessionId') sessionId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<SessionEquipmentDto> {
    const id = requireId(sessionId, 'Invalid Session identifier');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.sessionEquipment.listSessionEquipment(
        { sessionId: id },
        principal,
      ),
    );
  }

  @Post(':sessionId/equipment-issues')
  @ApiOperation({ operationId: 'reportTrainerEquipmentIssue' })
  @ApiParam({ name: 'sessionId', format: 'uuid' })
  // Optional: an app or a page from before 2026-12-31 sends none.
  @ApiHeader({ ...idempotencyHeader, required: false })
  @ApiBody({ type: SessionEquipmentIssueInputDto })
  @ApiCreatedResponse({ type: EquipmentIssueDto })
  @Header('Cache-Control', 'no-store')
  async report(
    @Param('sessionId') sessionId: string,
    @Headers('authorization') authorization: string | undefined,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: unknown,
  ): Promise<EquipmentIssueDto> {
    const id = requireId(sessionId, 'Invalid Session identifier');
    const input = parsed(parseSessionIssueInput(body), 'Invalid fault report');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.sessionEquipment.reportSessionIssue(
        { ...input, sessionId: id },
        principal,
        optionalIdempotencyKey(key),
      ),
    );
  }
}

// Staff usability 1.3 and 3.9: a Trainer or an Assistant reports a fault from
// her Perfil at one of her Branches, without a Session.
@Controller({ path: 'staff/branches', version: '1' })
@ApiBearerAuth()
export class StaffBranchEquipmentController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get(':branchId/equipment')
  @ApiOperation({ operationId: 'listStaffBranchEquipment' })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  @ApiOkResponse({ type: BranchEquipmentDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Param('branchId') branchId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<BranchEquipmentDto> {
    const id = requireId(branchId, 'Invalid Branch identifier');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.sessionEquipment.listBranchEquipment(
        { branchId: id },
        principal,
      ),
    );
  }

  @Post(':branchId/equipment-issues')
  @ApiOperation({ operationId: 'reportStaffBranchEquipmentIssue' })
  @ApiParam({ name: 'branchId', format: 'uuid' })
  // Optional: an app or a page from before 2026-12-31 sends none.
  @ApiHeader({ ...idempotencyHeader, required: false })
  @ApiBody({ type: SessionEquipmentIssueInputDto })
  @ApiCreatedResponse({ type: EquipmentIssueDto })
  @Header('Cache-Control', 'no-store')
  async report(
    @Param('branchId') branchId: string,
    @Headers('authorization') authorization: string | undefined,
    @Headers('idempotency-key') key: string | undefined,
    @Body() body: unknown,
  ): Promise<EquipmentIssueDto> {
    const id = requireId(branchId, 'Invalid Branch identifier');
    const input = parsed(parseSessionIssueInput(body), 'Invalid fault report');
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.sessionEquipment.reportBranchIssue(
        { ...input, branchId: id },
        principal,
        optionalIdempotencyKey(key),
      ),
    );
  }
}
