import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import { civilMonth, ExpenseCategoryTotalDto } from '../back-office.dto';

export class PendingExpenseDto {
  @ApiProperty({ format: 'uuid' }) recurringExpenseId!: string;
  @ApiProperty({
    format: 'date',
    description: 'First day of the month to pay',
  })
  month!: string;
  @ApiProperty({ format: 'uuid' }) expenseCategoryId!: string;
  @ApiProperty() expenseCategoryName!: string;
  @ApiProperty({ type: String, nullable: true }) detail!: string | null;
  @ApiProperty({ description: 'What it last cost, BOB centavos' })
  expectedCentavos!: number;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'The month it last cost that; null once every payment was eliminated',
  })
  previousMonth!: string | null;
}

export class PendingExpensesDto {
  @ApiProperty({ type: PendingExpenseDto, isArray: true })
  items!: PendingExpenseDto[];
}

export class ExpenseMonthSummaryDto {
  @ApiProperty({ format: 'date' }) month!: string;
  @ApiProperty({ type: PendingExpenseDto, isArray: true })
  pending!: PendingExpenseDto[];
  @ApiProperty({ description: 'BOB centavos' }) pendingCentavos!: number;
  @ApiProperty({
    description:
      'The month’s Expenses, a repeated one by the month it pays, BOB centavos',
  })
  totalCentavos!: number;
  @ApiProperty({ type: ExpenseCategoryTotalDto, isArray: true })
  byCategory!: ExpenseCategoryTotalDto[];
}

export class RepeatedExpenseEndDto {
  @ApiProperty({
    example: '2026-11',
    description: 'The first month it is no longer expected',
  })
  month!: string;
}

export const parseExpenseMonthQuery = (value: unknown) =>
  z.strictObject({ branchId: z.uuid(), month: civilMonth }).safeParse(value);

export const parsePendingExpensesQuery = (value: unknown) =>
  z
    .strictObject({ branchId: z.uuid(), expenseCategoryId: z.uuid() })
    .safeParse(value);

export const parseRepeatedExpenseEnd = (value: unknown) =>
  z.strictObject({ month: civilMonth }).safeParse(value);
