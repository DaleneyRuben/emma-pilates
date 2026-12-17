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
  ChangeStaffPayPeriodDto,
  parseChangeStaffPayPeriod,
  StaffPayPeriodDto,
  toStaffPayPeriodDto,
} from './staff-pay-periods.dto';

// AFT-026 (RW-personal-periodo): an Instructora's «Período de pago» on her
// web profile, the Administrator's only.
@Controller({ path: 'administrator/staff-members', version: '1' })
@ApiBearerAuth()
export class StaffPayPeriodsController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get(':staffMemberId/pay-period')
  @ApiOperation({ operationId: 'getStaffMemberPayPeriod' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiOkResponse({ type: StaffPayPeriodDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<StaffPayPeriodDto> {
    const id = requireId(staffMemberId, 'Invalid staff member identifier');
    const principal = await this.authenticate(authorization);
    return toStaffPayPeriodDto(
      await run(() =>
        this.operations.staffPayPeriods.read({ staffMemberId: id }, principal),
      ),
    );
  }

  @Put(':staffMemberId/pay-period')
  @ApiOperation({ operationId: 'changeStaffMemberPayPeriod' })
  @ApiParam({ name: 'staffMemberId', format: 'uuid' })
  @ApiBody({ type: ChangeStaffPayPeriodDto })
  @ApiOkResponse({ type: StaffPayPeriodDto })
  @Header('Cache-Control', 'no-store')
  async change(
    @Param('staffMemberId') staffMemberId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<StaffPayPeriodDto> {
    const id = requireId(staffMemberId, 'Invalid staff member identifier');
    const command = parsed(
      parseChangeStaffPayPeriod(body),
      'Invalid pay period',
    );
    const principal = await this.authenticate(authorization);
    return toStaffPayPeriodDto(
      await run(async () => {
        await this.operations.staffPayPeriods.change(
          { staffMemberId: id, ...command },
          principal,
        );
        return this.operations.staffPayPeriods.read(
          { staffMemberId: id },
          principal,
        );
      }),
    );
  }
}
