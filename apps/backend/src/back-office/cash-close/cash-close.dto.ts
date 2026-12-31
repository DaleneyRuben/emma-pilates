import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import {
  cashCloseExplanationReasons,
  type CashCloseExplanationReason,
} from './cash-close-explanation-rules';
import type { CashCloseExplanationView } from './prisma-cash-close-explanations';
import type {
  CashCloseHistory,
  CashCloseView,
  CashToday,
} from './prisma-cash-closes';

export const cashDayStatuses = ['closed', 'missing', 'open'] as const;

export class CashCloseExplanationDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({
    enum: cashCloseExplanationReasons,
    description:
      'Money missing: wrong_change, paid_from_drawer. Money left over: overcharged, unrecorded_payment. Either: unknown, other',
  })
  reason!: CashCloseExplanationReason;
  @ApiProperty({
    type: String,
    nullable: true,
    description: 'What was written, only with the reason other',
  })
  detail!: string | null;
  @ApiProperty({ format: 'date-time' }) explainedAt!: string;
  @ApiProperty() explainedByName!: string;
}

export class CashCloseDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ format: 'date', description: 'Bolivia civil day closed' })
  businessDate!: string;
  @ApiProperty({
    description: 'Confirmed cash Payments at the Branch that day, at the close',
  })
  expectedCentavos!: number;
  @ApiProperty() cashPaymentCount!: number;
  @ApiProperty() countedCentavos!: number;
  @ApiProperty({ description: 'Counted minus expected' })
  differenceCentavos!: number;
  @ApiProperty({ type: String, nullable: true }) note!: string | null;
  @ApiProperty({ format: 'date-time' }) closedAt!: string;
  @ApiProperty() closedByName!: string;
  @ApiPropertyOptional({
    type: CashCloseExplanationDto,
    nullable: true,
    description:
      'What happened with the difference: the latest answer, or null. Older builds ignore it',
  })
  explanation?: CashCloseExplanationDto | null;
}

export class CashTodayDto {
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ format: 'date', description: 'Today in Bolivia' })
  businessDate!: string;
  @ApiProperty({
    description:
      'Cash Payments at the Branch today, so far: confirmed, and voided ones too, since a void returns no money',
  })
  expectedCentavos!: number;
  @ApiProperty() cashPaymentCount!: number;
  @ApiPropertyOptional({
    description:
      'The voided cash sales inside expectedCentavos, shown on their own line («Ventas anuladas (efectivo en caja)»)',
  })
  voidedCashCentavos?: number;
  @ApiPropertyOptional({
    description:
      'Staff usability 3.5: true for an Assistant until the day is closed. The app then hides «Esperado» and «Diferencia» and asks for the count only. Older builds ignore it',
  })
  blindCount?: boolean;
  @ApiProperty({ type: CashCloseDto, nullable: true })
  close!: CashCloseDto | null;
  @ApiPropertyOptional({
    type: CashCloseDto,
    nullable: true,
    description:
      'The Branch’s latest close of the previous seven days with a difference, no note and no explanation. Older builds ignore it',
  })
  toExplain?: CashCloseDto | null;
}

export class CashCloseExplanationInputDto {
  @ApiProperty({
    enum: cashCloseExplanationReasons,
    description: 'Must answer the sign of the difference',
  })
  reason!: CashCloseExplanationReason;
  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: 500,
    description: 'Required with the reason other, and only with it',
  })
  detail?: string | null;
  @ApiProperty({
    type: String,
    format: 'uuid',
    nullable: true,
    required: false,
    description:
      'The explanation on the screen when this one was given; null when there was none',
  })
  replacesId?: string | null;
}

export class CashCloseInputDto {
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ minimum: 0, description: 'Cash counted in the drawer' })
  countedCentavos!: number;
  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: 500,
  })
  note?: string | null;
  @ApiPropertyOptional({
    minimum: 0,
    description:
      'The expected cash on the screen; another one now answers 409 cash_close_expected_changed and closes nothing. A blind count sends it too, and never shows it',
  })
  expectedCentavos?: number;
}

export class CashCloseHistoryEntryDto extends CashCloseDto {
  @ApiProperty({
    description:
      'How the day’s cash sales moved after the close: a sale recorded later (+). A void returns no money, so it does not move them',
  })
  adjustmentCentavos!: number;
  @ApiPropertyOptional({
    description:
      'A close made since 1.7.0 with a difference, no note and no explanation («Sin explicar»)',
  })
  unexplained?: boolean;
}

export class CashDayDto {
  @ApiProperty({ format: 'date' }) businessDate!: string;
  @ApiProperty({
    enum: cashDayStatuses,
    description: 'missing: a past day with cash sales and no close',
  })
  status!: (typeof cashDayStatuses)[number];
  @ApiProperty({
    description: 'The day’s cash Payments now, voided ones included',
  })
  cashSalesCentavos!: number;
  @ApiProperty() cashPaymentCount!: number;
  @ApiPropertyOptional({
    description: 'The voided cash sales inside cashSalesCentavos',
  })
  voidedCashCentavos?: number;
  @ApiProperty({ type: CashCloseHistoryEntryDto, nullable: true })
  close!: CashCloseHistoryEntryDto | null;
}

export class CashCloseHistoryDto {
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ example: '2026-10', description: 'Bolivia month' })
  month!: string;
  @ApiProperty({ description: 'Past days with cash sales and no close' })
  missingDays!: number;
  @ApiProperty({
    type: CashDayDto,
    isArray: true,
    description: 'Days with cash sales or a close, newest first',
  })
  days!: CashDayDto[];
}

const uuid = z.uuid();

export const parseCashTodayQuery = (value: unknown) =>
  z.object({ branchId: uuid }).safeParse(value);

export const parseCashCloseInput = (value: unknown) =>
  z
    .object({
      branchId: uuid,
      countedCentavos: z.int().min(0).max(100_000_000),
      note: z
        .string()
        .max(500)
        .nullish()
        .transform((note) => note ?? null),
      expectedCentavos: z.int().min(0).optional(),
    })
    .safeParse(value);

// The length and the sign of the difference are the rules' to check, so both
// answer `invalid_back_office_value`.
export const parseCashCloseExplanationInput = (value: unknown) =>
  z
    .object({
      reason: z.enum(cashCloseExplanationReasons),
      detail: z
        .string()
        .nullish()
        .transform((detail) => detail ?? null),
      replacesId: uuid.nullish().transform((id) => id ?? null),
    })
    .safeParse(value);

export const parseCashCloseHistoryQuery = (value: unknown) =>
  z
    .object({
      branchId: uuid,
      month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
    })
    .safeParse(value);

const civil = (date: Date): string => date.toISOString().slice(0, 10);

export const toCashCloseExplanationDto = (
  explanation: CashCloseExplanationView,
): CashCloseExplanationDto => ({
  ...explanation,
  explainedAt: explanation.explainedAt.toISOString(),
});

export const toCashCloseDto = (close: CashCloseView): CashCloseDto => ({
  ...close,
  businessDate: civil(close.businessDate),
  closedAt: close.closedAt.toISOString(),
  explanation:
    close.explanation === null
      ? null
      : toCashCloseExplanationDto(close.explanation),
});

export const toCashTodayDto = (today: CashToday): CashTodayDto => ({
  ...today,
  businessDate: civil(today.businessDate),
  close: today.close === null ? null : toCashCloseDto(today.close),
  toExplain: today.toExplain === null ? null : toCashCloseDto(today.toExplain),
});

export const toCashCloseHistoryDto = (
  history: CashCloseHistory,
): CashCloseHistoryDto => ({
  ...history,
  days: history.days.map((day) => ({
    ...day,
    businessDate: civil(day.businessDate),
    close:
      day.close === null
        ? null
        : {
            ...toCashCloseDto(day.close),
            adjustmentCentavos: day.close.adjustmentCentavos,
            unexplained: day.close.unexplained,
          },
  })),
});
