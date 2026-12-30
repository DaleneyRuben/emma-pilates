import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';

export class PayStatementLineDto {
  @ApiProperty({
    enum: [
      'class',
      'minimum_not_met',
      'commission',
      'base',
      'new_client',
      'bonus',
      'evaluation',
      'attendance_pending',
      'nobody_attended',
      'attendance_in_review',
    ],
    description:
      'evaluation (owner, 2026-11-28): one Evaluation a Nutritionist held that the Client attended («Asistió»), at her pay per Evaluation. Staff usability batch (2026-12-09): attendance_pending (Bs 0 until the Trainer saves Attendance; for a Nutritionist, since 2026-12-10, an Evaluation she has not marked «Asistió» or «Faltó»; left out of her own statements for both roles), nobody_attended (the nobody-attended share), attendance_in_review (Bs 0 while the Administrator reviews it; left out of her own statements). An Evaluation marked «Faltó» pays nothing and has no line (owner, 2026-12-10).',
  })
  kind!:
    | 'class'
    | 'minimum_not_met'
    | 'commission'
    | 'base'
    | 'new_client'
    | 'bonus'
    | 'evaluation'
    | 'attendance_pending'
    | 'nobody_attended'
    | 'attendance_in_review';
  @ApiProperty() detail!: string;
  @ApiProperty({ description: 'BOB centavos' }) amountCentavos!: number;
}

export class MissingAttendanceDto {
  @ApiProperty({ example: 'mar 15 dic' }) day!: string;
  @ApiProperty({ example: '19:00' }) time!: string;
  @ApiProperty({ example: 'Reformer' }) classType!: string;
}

export class PayStatementDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) staffMemberId!: string;
  @ApiProperty() staffMemberName!: string;
  @ApiProperty({
    format: 'date',
    description: 'First day of the month the period starts in',
  })
  month!: string;
  @ApiProperty({ format: 'date', description: 'BKO-009: first day paid' })
  periodStart!: string;
  @ApiProperty({
    format: 'date',
    description: 'BKO-009: the day after the last day paid (exclusive)',
  })
  periodEnd!: string;
  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    type: String,
    description:
      'AFT-027: the Evaluation a Nutritionist’s statement pays, one statement each; null for a period. Optional for older readers.',
  })
  evaluationId?: string | null;
  @ApiPropertyOptional({
    description:
      'AFT-027: the label every surface shows, «Miércoles 16 dic», «Semana 7–13 dic», «1–15 dic», «Diciembre» or «Evaluación · Mariana Peña». Optional for older readers.',
  })
  periodLabel?: string;
  @ApiProperty({
    format: 'date',
    description:
      'Finding 105: the first Bolivia day the statement can be approved (a Trainer the day after the period, the Coordinator seven days later)',
  })
  approvableOn!: string;
  @ApiProperty({ enum: ['draft', 'approved'] })
  state!: 'draft' | 'approved';
  @ApiProperty({ description: 'BOB centavos' }) totalCentavos!: number;
  @ApiProperty({ format: 'uuid', nullable: true, type: String })
  salaryPaymentId!: string | null;
  @ApiPropertyOptional({
    nullable: true,
    type: Number,
    description:
      'BOB centavos actually paid, which may differ from totalCentavos (owner, 2026-11-28); null until paid. Optional for older readers.',
  })
  paidAmountCentavos?: number | null;
  @ApiProperty({ type: PayStatementLineDto, isArray: true })
  lines!: PayStatementLineDto[];
  @ApiPropertyOptional({
    type: Number,
    description:
      "Owner, 2026-12-10: a Nutritionist's Evaluations in the period she has not marked «Asistió» or «Faltó» yet (Bs 0, they hold the approval with pay_statement_attendance_pending). Only on Nutritionist statements; her own statements leave those lines out.",
  })
  unmarkedEvaluations?: number;
  @ApiPropertyOptional({
    type: Number,
    description:
      "Owner, round 4 (2026-12-10): a Trainer's classes in the period still waiting for their Attendance (attendance_pending, Bs 0). Classes in review are counted apart in classesInReview. Only on Trainer statements; her own statements leave those lines out.",
  })
  classesWithoutAttendance?: number;
  @ApiPropertyOptional({
    type: Number,
    description:
      "Retest OBS22: a Trainer's classes in the period in review (attendance_in_review: she marked someone attended, the front desk recorded no arrival; Bs 0 until the Administrator answers). Only on Trainer statements; her own statements leave those lines out.",
  })
  classesInReview?: number;
  @ApiPropertyOptional({
    type: MissingAttendanceDto,
    isArray: true,
    description:
      "AFT-027 (E-M01q): on a Trainer's own statement, each class still waiting for its Attendance. Only on her own Trainer statements.",
  })
  missingAttendance?: MissingAttendanceDto[];
}

// Finding 112: approving records the Salary Payment, so it carries the photo
// of the transfer. Left out, the rule answers salary_receipt_required.
export class PayStatementApprovalDto {
  @ApiProperty({
    format: 'uuid',
    description: 'A ready transfer_receipt upload of hers (finding 112)',
  })
  receiptImageAssetId!: string;
  @ApiPropertyOptional({
    minimum: 1,
    description:
      'BOB centavos actually paid (owner, 2026-11-28); left out, the statement total',
  })
  amountCentavos?: number;
  @ApiPropertyOptional({
    format: 'date',
    description:
      'The Bolivia day it was paid, not after today (owner, 2026-11-28); left out, today',
  })
  paidOn?: string;
  @ApiPropertyOptional({
    minimum: 0,
    description:
      'The statement total on the screen, in BOB centavos; another total now answers 409 pay_statement_total_changed and pays nothing',
  })
  expectedTotalCentavos?: number;
}

export const parsePayStatementApproval = (value: unknown) =>
  z
    .strictObject({
      receiptImageAssetId: z.uuid().optional(),
      amountCentavos: z.number().int().optional(),
      expectedTotalCentavos: z.number().int().min(0).optional(),
      paidOn: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    })
    .safeParse(value ?? {});

export class PayStatementDraftDto {
  @ApiProperty() drafted!: number;
}

export class OwnSalaryPaymentDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ description: 'BOB centavos' }) amountCentavos!: number;
  @ApiProperty({ format: 'date' }) paidOn!: string;
  @ApiProperty({ nullable: true, type: String, description: 'BKO-008' })
  receiptUrl!: string | null;
}
