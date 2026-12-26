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
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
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
import { civilText } from '../prisma-audit';
import type { PendingExpense } from './repeated-expenses';
import {
  ExpenseMonthSummaryDto,
  parseExpenseMonthQuery,
  parsePendingExpensesQuery,
  parseRepeatedExpenseEnd,
  PendingExpensesDto,
  RepeatedExpenseEndDto,
} from './repeated-expenses.dto';

const toPendingDto = (pending: PendingExpense) => ({
  recurringExpenseId: pending.recurringExpenseId,
  month: civilText(pending.month),
  expenseCategoryId: pending.expenseCategoryId,
  expenseCategoryName: pending.expenseCategoryName,
  detail: pending.detail,
  expectedCentavos: pending.expectedCentavos,
  previousMonth:
    pending.previousMonth === null ? null : civilText(pending.previousMonth),
});

// «Se repite cada mes» (owner, 2026-12-23): what is still to pay in Gastos.
@Controller({ path: 'administrator/recurring-expenses', version: '1' })
@ApiBearerAuth()
export class AdministratorRepeatedExpensesController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get('month')
  @ApiOperation({ operationId: 'getExpenseMonth' })
  @ApiQuery({ name: 'branchId', required: true, schema: { format: 'uuid' } })
  @ApiQuery({ name: 'month', required: true, example: '2026-11' })
  @ApiOkResponse({ type: ExpenseMonthSummaryDto })
  @Header('Cache-Control', 'no-store')
  async month(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<ExpenseMonthSummaryDto> {
    const input = parsed(parseExpenseMonthQuery(query), 'Invalid month');
    const principal = await this.authenticate(authorization);
    const month = await run(() =>
      this.operations.expenses.expenseMonth(input, principal),
    );
    return {
      ...month,
      month: civilText(month.month),
      pending: month.pending.map(toPendingDto),
    };
  }

  @Get('pending')
  @ApiOperation({ operationId: 'listPendingExpenses' })
  @ApiQuery({ name: 'branchId', required: true, schema: { format: 'uuid' } })
  @ApiQuery({
    name: 'expenseCategoryId',
    required: true,
    schema: { format: 'uuid' },
  })
  @ApiOkResponse({ type: PendingExpensesDto })
  @Header('Cache-Control', 'no-store')
  async pending(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<PendingExpensesDto> {
    const input = parsed(
      parsePendingExpensesQuery(query),
      'Invalid pending Expense filters',
    );
    const principal = await this.authenticate(authorization);
    const items = await run(() =>
      this.operations.expenses.pendingExpenses(input, principal),
    );
    return { items: items.map(toPendingDto) };
  }

  @Post(':recurringExpenseId/end')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'endRepeatedExpense' })
  @ApiParam({ name: 'recurringExpenseId', format: 'uuid' })
  @ApiBody({ type: RepeatedExpenseEndDto })
  @ApiNoContentResponse()
  async end(
    @Param('recurringExpenseId') recurringExpenseId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<void> {
    const id = requireId(recurringExpenseId, 'Invalid identifier');
    const input = parsed(parseRepeatedExpenseEnd(body), 'Invalid month');
    const principal = await this.authenticate(authorization);
    await run(() =>
      this.operations.expenses.endRepeatedExpense(
        { recurringExpenseId: id, ...input },
        principal,
      ),
    );
  }
}
