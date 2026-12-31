import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import type { StaffSalaries } from './staff-salaries';

export const staffSalaryKinds = ['monthly', 'per_evaluation'] as const;

export class StaffSalaryDto {
  @ApiProperty({ description: 'Bs in centavos: a month, or one Evaluation' })
  amountCentavos!: number;
  @ApiProperty({ example: '2026-11', description: 'The first month it pays' })
  effectiveFrom!: string;
  @ApiProperty({
    nullable: true,
    type: String,
    example: '2026-12',
    description:
      'The month the next amount took over; null for the current one',
  })
  effectiveUntil!: string | null;
}

export class StaffSalariesDto {
  @ApiProperty({
    enum: staffSalaryKinds,
    description:
      'monthly: an Assistant’s salary or a Coordinator’s base; per_evaluation: a Nutritionist’s pay per Evaluation',
  })
  kind!: (typeof staffSalaryKinds)[number];
  @ApiProperty({ type: [StaffSalaryDto], description: 'Newest first' })
  history!: StaffSalaryDto[];
  @ApiProperty({
    nullable: true,
    type: String,
    example: '2026-12',
    description:
      'The first month with Evaluations no amount pays yet; a new amount may start there. Null when there is none',
  })
  owedSince!: string | null;
}

export class SetStaffSalaryDto {
  @ApiProperty({ minimum: 1 }) amountCentavos!: number;
  @ApiProperty({
    example: '2026-12',
    description: 'The current month or a later one, or from `owedSince` on',
  })
  effectiveFrom!: string;
}

export const parseSetStaffSalary = (value: unknown) =>
  z
    .strictObject({
      amountCentavos: z.number().int(),
      effectiveFrom: z.string().regex(/^\d{4}-\d{2}$/),
    })
    .safeParse(value);

const monthText = (date: Date) => date.toISOString().slice(0, 7);

export const toStaffSalariesDto = (
  view: Awaited<ReturnType<StaffSalaries['read']>>,
): StaffSalariesDto => ({
  kind: view.kind,
  owedSince: view.owedSince === null ? null : monthText(view.owedSince),
  history: view.history.map((row) => ({
    amountCentavos: row.amountCentavos,
    effectiveFrom: monthText(row.effectiveFrom),
    effectiveUntil:
      row.effectiveUntil === null ? null : monthText(row.effectiveUntil),
  })),
});
