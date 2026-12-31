import { ApiProperty } from '@nestjs/swagger';
import { civilStatement } from './own-pay-views';
import { civilText } from './pay-period';
import { PayStatementDto } from './pay-statements.dto';
import type { StaffPay } from './staff-pay';

export const staffPayRoles = [
  'trainer',
  'coordinator',
  'assistant',
  'nutritionist',
] as const;
export const staffPayStandings = ['to_pay', 'later', 'paid'] as const;
export const payoutQrStates = ['none', 'available', 'flagged'] as const;

export class StaffPayTotalDto {
  @ApiProperty() count!: number;
  @ApiProperty({ description: 'BOB centavos; Pagado adds what was paid' })
  totalCentavos!: number;
}

export class StaffPayRowDto {
  @ApiProperty({ type: PayStatementDto }) statement!: PayStatementDto;
  @ApiProperty({ enum: staffPayRoles }) role!: (typeof staffPayRoles)[number];
  @ApiProperty({
    enum: staffPayStandings,
    description:
      'to_pay: it can be paid now; later: from its approvableOn; paid: paid in the month',
  })
  standing!: (typeof staffPayStandings)[number];
  @ApiProperty({ format: 'date', nullable: true, type: String })
  paidOn!: string | null;
  @ApiProperty({ nullable: true, type: Number, description: 'BOB centavos' })
  paidAmountCentavos!: number | null;
  @ApiProperty({ description: 'Its Salary Payment carries a receipt' })
  hasReceipt!: boolean;
  @ApiProperty({
    enum: payoutQrStates,
    description:
      'none: no QR uploaded; flagged: the Administrator reported a problem',
  })
  payoutQr!: (typeof payoutQrStates)[number];
}

export class StaffWithoutAmountDto {
  @ApiProperty({ format: 'uuid' }) staffMemberId!: string;
  @ApiProperty() staffMemberName!: string;
  @ApiProperty({
    nullable: true,
    type: String,
    example: '2026-11',
    description:
      'The first month without an amount, of who has one that starts later; null for who has none at all',
  })
  month!: string | null;
}

export class StaffPayDto {
  @ApiProperty({ example: '2026-11' }) month!: string;
  @ApiProperty({ type: StaffPayTotalDto }) toPay!: StaffPayTotalDto;
  @ApiProperty({ type: StaffPayTotalDto }) later!: StaffPayTotalDto;
  @ApiProperty({ type: StaffPayTotalDto }) paid!: StaffPayTotalDto;
  @ApiProperty({
    type: [StaffPayRowDto],
    description: 'Por pagar, then Más adelante, then Pagado (newest first)',
  })
  rows!: StaffPayRowDto[];
  @ApiProperty({
    type: [StaffWithoutAmountDto],
    description:
      'Nutritionists who held Evaluations by this month with no pay per Evaluation set for them, so no row says what they are owed',
  })
  withoutAmount!: StaffWithoutAmountDto[];
}

export const toStaffPayDto = (
  view: Awaited<ReturnType<StaffPay['readStaffPay']>>,
): StaffPayDto => ({
  month: civilText(view.month).slice(0, 7),
  rows: view.rows.map((row) => ({
    ...row,
    statement: civilStatement(row.statement),
    role: row.role as StaffPayRowDto['role'],
    paidOn: row.paidOn === null ? null : civilText(row.paidOn),
  })),
  toPay: view.toPay,
  later: view.later,
  paid: view.paid,
  withoutAmount: view.withoutAmount.map(({ month, ...person }) => ({
    ...person,
    month: month === null ? null : month.toISOString().slice(0, 7),
  })),
});
