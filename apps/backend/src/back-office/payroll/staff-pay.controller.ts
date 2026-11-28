import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import type { PrincipalResolver } from '../../system-identity/authentication/bearer-principal';
import {
  BackOfficeController,
  backOfficeOperations,
  run,
  type BackOfficeOperations,
} from '../back-office-http';
import { parseCivilMonth } from '../civil-month';
import { StaffPayDto, toStaffPayDto } from './staff-pay.dto';

// Owner, 2026-11-28: «Sueldos del personal» in the app (E-D31) and Dinero ›
// Sueldos › «Personal» on the web, the Administrator's only.
@Controller({ path: 'administrator/staff-pay', version: '1' })
@ApiBearerAuth()
export class StaffPayController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get()
  @ApiOperation({ operationId: 'getStaffPay' })
  @ApiQuery({ name: 'month', required: true, example: '2026-11' })
  @ApiOkResponse({ type: StaffPayDto })
  @Header('Cache-Control', 'no-store')
  async read(
    @Headers('authorization') authorization: string | undefined,
    @Query('month') month: string | undefined,
  ): Promise<StaffPayDto> {
    const parsedMonth = parseCivilMonth(month);
    if (parsedMonth === null) {
      throw new BadRequestException({
        code: 'invalid_request',
        detail: 'month must be YYYY-MM',
      });
    }
    const principal = await this.authenticate(authorization);
    return toStaffPayDto(
      await run(() =>
        this.operations.staffPay.readStaffPay(
          { month: parsedMonth },
          principal,
        ),
      ),
    );
  }
}
