import {
  BadRequestException,
  Controller,
  Get,
  Header,
  Headers,
  Inject,
  Param,
  Query,
  Res,
  StreamableFile,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiProduces,
  ApiQuery,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { OBJECT_STORAGE } from '../../uploads/object-storage.module';
import { receiptVariants } from '../../uploads/private-image-object';
import { authenticatedPrincipalResolver } from '../../system-identity/authentication/authentication.controller';
import type { PrincipalResolver } from '../../system-identity/authentication/bearer-principal';
import {
  BackOfficeController,
  backOfficeOperations,
  run,
  type BackOfficeOperations,
  type ReceiptStorage,
  streamSalaryReceipt,
} from '../back-office-http';
import { civilStatement, ownSalaryPayment } from './own-pay-views';
import { OwnSalaryPaymentDto, PayStatementDto } from './pay-statements.dto';
import { parseCivilMonth } from '../civil-month';
import {
  OwnEarlierMonthDto,
  OwnMonthEarningsDto,
  toOwnEarlierMonthDtos,
  toOwnMonthEarningsDto,
} from './own-earnings.dto';

// ADR-0111: «Mis pagos» for every paid Staff Member, beside her payout QR.
// Each read is keyed on the signed-in Staff Member, never on an identifier
// the caller sends.
@Controller({ path: 'staff-members/current', version: '1' })
@ApiBearerAuth()
export class OwnPayController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
    @Inject(OBJECT_STORAGE) private readonly storage: ReceiptStorage,
  ) {
    super(operations, resolver);
  }

  @Get('pay-statements')
  @ApiOperation({ operationId: 'listCurrentStaffPayStatements' })
  @ApiOkResponse({ type: PayStatementDto, isArray: true })
  @Header('Cache-Control', 'no-store')
  async statements(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<PayStatementDto[]> {
    const principal = await this.authenticate(authorization);
    const statements = await run(() =>
      this.operations.payStatements.listOwnStatements(principal),
    );
    return statements.map(civilStatement);
  }

  // Follow-up 339a, «Lo que ganaste por mes» (M10p): the month asked for.
  @Get('earnings')
  @ApiOperation({ operationId: 'getCurrentStaffEarnings' })
  @ApiQuery({ name: 'month', required: true, example: '2026-12' })
  @ApiOkResponse({ type: OwnMonthEarningsDto })
  @Header('Cache-Control', 'no-store')
  async earnings(
    @Headers('authorization') authorization: string | undefined,
    @Query('month') month: string | undefined,
  ): Promise<OwnMonthEarningsDto> {
    const parsedMonth = parseCivilMonth(month);
    if (parsedMonth === null) {
      throw new BadRequestException({
        code: 'invalid_request',
        detail: 'month must be YYYY-MM',
      });
    }
    const principal = await this.authenticate(authorization);
    return toOwnMonthEarningsDto(
      await run(() =>
        this.operations.ownEarnings.readMonth(parsedMonth, principal),
      ),
    );
  }

  // «Meses anteriores»: each earlier month she earned in, newest first.
  @Get('earnings/months')
  @ApiOperation({ operationId: 'listCurrentStaffEarningMonths' })
  @ApiOkResponse({ type: OwnEarlierMonthDto, isArray: true })
  @Header('Cache-Control', 'no-store')
  async earningMonths(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<OwnEarlierMonthDto[]> {
    const principal = await this.authenticate(authorization);
    return toOwnEarlierMonthDtos(
      await run(() => this.operations.ownEarnings.listMonths(principal)),
    );
  }

  @Get('salary-payments')
  @ApiOperation({ operationId: 'listCurrentStaffSalaryPayments' })
  @ApiOkResponse({ type: OwnSalaryPaymentDto, isArray: true })
  @Header('Cache-Control', 'no-store')
  async payments(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<OwnSalaryPaymentDto[]> {
    const principal = await this.authenticate(authorization);
    const payments = await run(() =>
      this.operations.salaryPayments.listOwnSalaryPayments(principal),
    );
    return payments.map((payment) =>
      ownSalaryPayment(
        payment,
        '/api/v1/staff-members/current/salary-payments',
      ),
    );
  }

  // BKO-008: `readable` fits the enlarged viewer, `thumbnail` a list row.
  @Get('salary-payments/:salaryPaymentId/receipt')
  @ApiOperation({ operationId: 'getCurrentStaffSalaryPaymentReceipt' })
  @ApiParam({ name: 'salaryPaymentId', format: 'uuid' })
  @ApiQuery({ name: 'variant', required: false, enum: receiptVariants })
  @ApiProduces('image/jpeg', 'image/png', 'image/webp')
  @ApiOkResponse({ schema: { type: 'string', format: 'binary' } })
  async receipt(
    @Param('salaryPaymentId') salaryPaymentId: string,
    @Query('variant') variant: string | undefined,
    @Headers('authorization') authorization: string | undefined,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StreamableFile> {
    const principal = await this.authenticate(authorization);
    return streamSalaryReceipt(
      (command) =>
        this.operations.salaryReceipts.readOwnSalaryReceipt(command, principal),
      this.storage,
      { salaryPaymentId, variant },
      response,
    );
  }
}
