import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { CostLineKind } from './cost-lines';

export class BudgetLineResultDto {
  @ApiProperty() name!: string;
  @ApiProperty({ description: 'BOB centavos' }) budgetCentavos!: number;
  @ApiProperty({ description: 'BOB centavos' }) actualCentavos!: number;
}

export class BreakEvenProgressDto {
  @ApiProperty({ description: 'BOB centavos; 0 once the month reached it' })
  missingCentavos!: number;
  @ApiPropertyOptional({
    description:
      'What is missing in 8-class Plans at their price; absent when none is on sale',
  })
  listPlans?: number;
  @ApiPropertyOptional({ description: 'The same at the founder price' })
  founderPlans?: number;
}

export class MonthCostLineDto {
  @ApiProperty({ enum: ['expense', 'salaries', 'trainers', 'nutritionist'] })
  kind!: CostLineKind;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'The Expense Category; null for what the staff is paid',
  })
  name!: string | null;
  @ApiProperty({ description: 'BOB centavos' }) paidCentavos!: number;
  @ApiProperty({ description: 'BOB centavos' }) pendingCentavos!: number;
}

export class MonthCostsDto {
  @ApiProperty({
    description: 'Expenses not voided and Salary Payments, BOB centavos',
  })
  registeredCentavos!: number;
  @ApiProperty({
    description:
      'Repeated expenses, salaries, Trainers and consultations not paid yet, BOB centavos',
  })
  expectedCentavos!: number;
  @ApiPropertyOptional({ description: 'BOB centavos' })
  registeredExpensesCentavos?: number;
  @ApiPropertyOptional({ description: 'BOB centavos' })
  registeredSalariesCentavos?: number;
  @ApiPropertyOptional({
    description: 'The tax on the income up to the break-even, BOB centavos',
  })
  taxCentavos?: number;
  @ApiPropertyOptional({ type: MonthCostLineDto, isArray: true })
  lines?: MonthCostLineDto[];
  @ApiPropertyOptional({
    description: 'About how many classes the Trainers are still to be paid',
  })
  unpaidClasses?: number;
  @ApiPropertyOptional({
    description: 'Consultations the Nutritionist is still to be paid',
  })
  unpaidConsultations?: number;
}

export class MonthResultDto {
  @ApiProperty({ format: 'date', description: 'First day of the month' })
  month!: string;
  @ApiProperty({ description: 'Confirmed Payments, BOB centavos' })
  cashIncomeCentavos!: number;
  @ApiProperty({ description: 'Percent of cash income' })
  taxRatePercent!: number;
  @ApiProperty({ description: 'BOB centavos' }) taxCentavos!: number;
  @ApiProperty({ description: 'BOB centavos' })
  budgetSubtotalCentavos!: number;
  @ApiProperty({ description: 'Percent of the budget subtotal' })
  contingencyPercent!: number;
  @ApiProperty({ description: 'BOB centavos' }) contingencyCentavos!: number;
  @ApiProperty({ description: 'BOB centavos' }) budgetTotalCentavos!: number;
  @ApiProperty({ type: BudgetLineResultDto, isArray: true })
  lines!: BudgetLineResultDto[];
  @ApiProperty({ description: 'BOB centavos owed to the Nutritionist' })
  nutritionistCostCentavos!: number;
  @ApiPropertyOptional({
    description:
      'The month’s Salary Payments, BOB centavos. The Coordinator’s and reception’s also show as the actual of their budget lines',
  })
  salariesCentavos?: number;
  @ApiProperty({
    description:
      'Cash income less its tax and the month’s costs, registered and expected',
  })
  resultCentavos!: number;
  @ApiProperty({
    description:
      'Cash income that covers the month’s registered and expected costs and the tax on it',
  })
  breakEvenCentavos!: number;
  @ApiPropertyOptional({ type: MonthCostsDto })
  costs?: MonthCostsDto;
  @ApiPropertyOptional({
    type: BreakEvenProgressDto,
    nullable: true,
    description: 'Null while the month has no cost registered or expected',
  })
  breakEvenProgress?: BreakEvenProgressDto | null;
}

export class OpeningBudgetSeedDto {
  @ApiProperty() seeded!: boolean;
}
