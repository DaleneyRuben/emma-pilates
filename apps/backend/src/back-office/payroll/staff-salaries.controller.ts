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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import type { PrincipalResolver } from '../../system-identity/authentication/bearer-principal';
import {
  BackOfficeController,
  backOfficeOperations,
  parsed,
  requireId,
  run,
  type BackOfficeOperations,
} from '../back-office-http';
import {
  parseSetStaffSalary,
  SetStaffSalaryDto,
  StaffSalariesDto,
  toStaffSalariesDto,
} from './staff-salaries.dto';

// Owner, 2026-11-28: Estudio › Personal › «Sueldo», the Administrator's only;
// the Coordinator never sees pay.
@Controller({ path: 'administrator/staff-members', version: '1' })
@ApiBearerAuth()
export class StaffSalariesController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get(':staffMemberId/salaries')
  @ApiOperation({ operationId: 'getStaffMemberSalaries' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiOkResponse({ type: StaffSalariesDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StaffSalariesDto> {
    const id = requireId(staffMemberId, 'Invalid staff member identifier');
    const principal = await this.authenticate(authorization);
    return toStaffSalariesDto(
      await run(() =>
        this.operations.staffSalaries.read({ staffMemberId: id }, principal),
      ),
    );
  }

  @Post(':staffMemberId/salaries')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'setStaffMemberSalary' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiBody({ type: SetStaffSalaryDto })
  @ApiOkResponse({ type: StaffSalariesDto })
  @Header('Cache-Control', 'no-store')
  async set(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<StaffSalariesDto> {
    const id = requireId(staffMemberId, 'Invalid staff member identifier');
    const command = parsed(parseSetStaffSalary(body), 'Invalid salary');
    const principal = await this.authenticate(authorization);
    return toStaffSalariesDto(
      await run(async () => {
        await this.operations.staffSalaries.set(
          { staffMemberId: id, ...command },
          principal,
        );
        return this.operations.staffSalaries.read(
          { staffMemberId: id },
          principal,
        );
      }),
    );
  }
}
