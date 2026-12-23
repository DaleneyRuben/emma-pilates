import { equipmentControllers } from './equipment/equipment.controller';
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
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiCreatedResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { authenticatedPrincipalResolver } from '../system-identity/authentication/authentication.controller';
import type { PrincipalResolver } from '../system-identity/authentication/bearer-principal';
import {
  BackOfficeController,
  backOfficeOperations,
  idempotencyHeader,
  parsed,
  requireId,
  requireIdempotencyKey,
  run,
  type BackOfficeOperations,
} from './back-office-http';
import {
  AdminExpenseCategoryDto,
  AdminExpenseDto,
  AdminExpensePageDto,
  ExpenseCategoryInputDto,
  ExpenseChangeDto,
  ExpenseInputDto,
  ExpenseReportDto,
  ExpenseVoidDto,
  parseExpenseCategoryInput,
  parseExpenseChange,
  parseExpenseInput,
  parseExpenseQuery,
  parseExpenseReportQuery,
  parseExpenseVoid,
  parseWithdrawalQuery,
  supplyMovementFilters,
  WithdrawalPageDto,
} from './back-office.dto';
import { cashCloseControllers } from './cash-close/cash-close.controller';
import { AdministratorRepeatedExpensesController } from './expenses/repeated-expenses.controller';
import { payoutQrControllers } from './payout-qr/payout-qr.controller';
import { AdministratorFinanceController } from './finance/finance.controller';
import { payrollControllers } from './payroll/pay-statements.controller';
import { AdministratorSalaryPaymentsController } from './payroll/salary-payments.controller';
import { StaffSalariesController } from './payroll/staff-salaries.controller';
import { StaffPayPeriodsController } from './payroll/staff-pay-periods.controller';
import { StaffPayController } from './payroll/staff-pay.controller';
import { AdministratorSuppliesController } from './supplies/supplies.controller';

export {
  backOfficeOperations,
  type BackOfficeOperations,
} from './back-office-http';

const civil = (date: Date): string => date.toISOString().slice(0, 10);

const toExpenseDto = <
  Expense extends { incurredOn: Date; recurringMonth: Date | null },
>(
  expense: Expense,
) => ({
  ...expense,
  incurredOn: civil(expense.incurredOn),
  recurringMonth:
    expense.recurringMonth === null ? null : civil(expense.recurringMonth),
});

@Controller({ path: 'administrator/withdrawals', version: '1' })
@ApiBearerAuth()
export class AdministratorWithdrawalsController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get()
  @ApiOperation({ operationId: 'listAdminWithdrawals' })
  @ApiQuery({ name: 'branchId', required: true, schema: { format: 'uuid' } })
  @ApiQuery({ name: 'month', required: true, example: '2026-09' })
  @ApiQuery({ name: 'supplyId', required: false, schema: { format: 'uuid' } })
  @ApiQuery({
    name: 'kind',
    required: false,
    enum: supplyMovementFilters,
    description: 'Withdrawals when absent',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: WithdrawalPageDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<WithdrawalPageDto> {
    const input = parsed(
      parseWithdrawalQuery(query),
      'Invalid Withdrawal filters',
    );
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.supplies.listWithdrawals(input, principal),
    );
  }
}

@Controller({ path: 'administrator/expense-categories', version: '1' })
@ApiBearerAuth()
export class AdministratorExpenseCategoriesController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get()
  @ApiOperation({ operationId: 'listAdminExpenseCategories' })
  @ApiOkResponse({ type: AdminExpenseCategoryDto, isArray: true })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
  ): Promise<AdminExpenseCategoryDto[]> {
    const principal = await this.authenticate(authorization);
    return run(() => this.operations.expenses.listExpenseCategories(principal));
  }

  @Post()
  @ApiOperation({ operationId: 'createExpenseCategory' })
  @ApiBody({ type: ExpenseCategoryInputDto })
  @ApiCreatedResponse({ type: AdminExpenseCategoryDto })
  @Header('Cache-Control', 'no-store')
  async create(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<AdminExpenseCategoryDto> {
    const input = parsed(
      parseExpenseCategoryInput(body),
      'Invalid Expense Category',
    );
    const principal = await this.authenticate(authorization);
    return run(() =>
      this.operations.expenses.createExpenseCategory(input, principal),
    );
  }

  @Delete(':expenseCategoryId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ operationId: 'deleteExpenseCategory' })
  @ApiParam({ name: 'expenseCategoryId', format: 'uuid' })
  @ApiNoContentResponse()
  @Header('Cache-Control', 'no-store')
  async remove(
    @Param('expenseCategoryId') expenseCategoryId: string,
    @Headers('authorization') authorization: string | undefined,
  ): Promise<void> {
    const id = requireId(
      expenseCategoryId,
      'Invalid Expense Category identifier',
    );
    const principal = await this.authenticate(authorization);
    await run(() =>
      this.operations.expenses.deleteExpenseCategory(
        { expenseCategoryId: id },
        principal,
      ),
    );
  }
}

@Controller({ path: 'administrator/expenses', version: '1' })
@ApiBearerAuth()
export class AdministratorExpensesController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get()
  @ApiOperation({ operationId: 'listAdminExpenses' })
  @ApiQuery({ name: 'branchId', required: true, schema: { format: 'uuid' } })
  @ApiQuery({
    name: 'expenseCategoryId',
    required: false,
    schema: { format: 'uuid' },
  })
  @ApiQuery({ name: 'from', required: false, format: 'date' })
  @ApiQuery({ name: 'to', required: false, format: 'date' })
  @ApiQuery({
    name: 'month',
    required: false,
    example: '2026-11',
    description: 'Its Expenses, a repeated one by the month it pays',
  })
  @ApiQuery({
    name: 'voided',
    required: false,
    type: Boolean,
    description:
      'Only eliminated (true) or only standing (false); both when absent',
  })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'pageSize', required: false, type: Number })
  @ApiOkResponse({ type: AdminExpensePageDto })
  @Header('Cache-Control', 'no-store')
  async list(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<AdminExpensePageDto> {
    const input = parsed(parseExpenseQuery(query), 'Invalid Expense filters');
    const principal = await this.authenticate(authorization);
    const page = await run(() =>
      this.operations.expenses.listExpenses(input, principal),
    );
    return { ...page, items: page.items.map(toExpenseDto) };
  }

  @Post()
  @ApiOperation({ operationId: 'recordExpense' })
  @ApiHeader(idempotencyHeader)
  @ApiBody({ type: ExpenseInputDto })
  @ApiCreatedResponse({ type: AdminExpenseDto })
  @Header('Cache-Control', 'no-store')
  async record(
    @Headers('authorization') authorization: string | undefined,
    @Headers('idempotency-key') idempotencyKey: string | undefined,
    @Body() body: unknown,
  ): Promise<AdminExpenseDto> {
    const input = parsed(parseExpenseInput(body), 'Invalid Expense');
    const key = requireIdempotencyKey(idempotencyKey);
    const principal = await this.authenticate(authorization);
    return toExpenseDto(
      await run(() =>
        this.operations.expenses.recordExpense(input, principal, key),
      ),
    );
  }

  @Put(':expenseId')
  @ApiOperation({ operationId: 'updateExpense' })
  @ApiParam({ name: 'expenseId', format: 'uuid' })
  @ApiBody({ type: ExpenseChangeDto })
  @ApiOkResponse({ type: AdminExpenseDto })
  @Header('Cache-Control', 'no-store')
  async update(
    @Param('expenseId') expenseId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<AdminExpenseDto> {
    const id = requireId(expenseId, 'Invalid Expense identifier');
    const input = parsed(parseExpenseChange(body), 'Invalid Expense');
    const principal = await this.authenticate(authorization);
    return toExpenseDto(
      await run(() =>
        this.operations.expenses.updateExpense(
          { ...input, expenseId: id },
          principal,
        ),
      ),
    );
  }

  // Finding 104: «Eliminar gasto» voids it; nothing is deleted (ADR-0086).
  @Post(':expenseId/void')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ operationId: 'voidExpense' })
  @ApiParam({ name: 'expenseId', format: 'uuid' })
  @ApiBody({ type: ExpenseVoidDto })
  @ApiOkResponse({ type: AdminExpenseDto })
  @Header('Cache-Control', 'no-store')
  async void(
    @Param('expenseId') expenseId: string,
    @Headers('authorization') authorization: string | undefined,
    @Body() body: unknown,
  ): Promise<AdminExpenseDto> {
    const id = requireId(expenseId, 'Invalid Expense identifier');
    const input = parsed(parseExpenseVoid(body ?? {}), 'Invalid Expense void');
    const principal = await this.authenticate(authorization);
    return toExpenseDto(
      await run(() =>
        this.operations.expenses.voidExpense(
          { expenseId: id, ...input },
          principal,
        ),
      ),
    );
  }
}

@Controller({ path: 'administrator/reports', version: '1' })
@ApiBearerAuth()
export class AdministratorExpenseReportController extends BackOfficeController {
  constructor(
    @Inject(backOfficeOperations) operations: BackOfficeOperations,
    @Inject(authenticatedPrincipalResolver) resolver: PrincipalResolver,
  ) {
    super(operations, resolver);
  }

  @Get('expenses')
  @ApiOperation({ operationId: 'getExpenseReport' })
  @ApiQuery({ name: 'from', required: true, format: 'date-time' })
  @ApiQuery({ name: 'until', required: true, format: 'date-time' })
  @ApiQuery({ name: 'branchId', required: false, schema: { format: 'uuid' } })
  @ApiOkResponse({ type: ExpenseReportDto })
  @Header('Cache-Control', 'no-store')
  async expenses(
    @Headers('authorization') authorization: string | undefined,
    @Query() query: unknown,
  ): Promise<ExpenseReportDto> {
    const input = parsed(
      parseExpenseReportQuery(query),
      'Invalid report range',
    );
    const principal = await this.authenticate(authorization);
    return run(() => this.operations.report.expenseReport(input, principal));
  }
}

export const backOfficeControllers = [
  ...equipmentControllers,
  AdministratorSuppliesController,
  AdministratorWithdrawalsController,
  AdministratorSalaryPaymentsController,
  AdministratorExpenseCategoriesController,
  AdministratorExpensesController,
  AdministratorRepeatedExpensesController,
  AdministratorExpenseReportController,
  AdministratorFinanceController,
  ...payrollControllers,
  ...cashCloseControllers,
  ...payoutQrControllers,
  StaffSalariesController,
  StaffPayPeriodsController,
  StaffPayController,
];
