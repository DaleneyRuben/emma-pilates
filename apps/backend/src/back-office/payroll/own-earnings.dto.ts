import { ApiProperty } from '@nestjs/swagger';
import type { MonthEarnings } from './own-earnings';
import type { OwnEarnings } from './prisma-own-earnings';
import { civilText } from './pay-period';

export const payPeriodShapes = [
  'day',
  'week',
  'half',
  'month',
  'short',
] as const;
export const earningStandings = ['paid', 'in_review', 'running'] as const;
export const earningConceptKinds = [
  'base',
  'new_clients',
  'renewal_bonus',
] as const;

export class EarningPeriodDto {
  @ApiProperty({ format: 'uuid' }) statementId!: string;
  @ApiProperty({ description: '«Semana 7–13 dic», «1–15 dic», «Diciembre»' })
  label!: string;
  @ApiProperty({ format: 'date' }) periodStart!: string;
  @ApiProperty({ format: 'date', description: 'Exclusive' }) periodEnd!: string;
  @ApiProperty({ description: 'BOB centavos earned in the month read' })
  amountCentavos!: number;
  @ApiProperty({
    enum: payPeriodShapes,
    description: 'short: the leftover days of a change of period',
  })
  kind!: (typeof payPeriodShapes)[number];
  @ApiProperty({ description: 'Her classes in it dated in the month read' })
  classCount!: number;
  @ApiProperty({
    enum: earningStandings,
    description: 'in_review: over, waiting to be paid; running: still going',
  })
  standing!: (typeof earningStandings)[number];
  @ApiProperty({
    description:
      'Her classes still without Attendance, which hold it in review',
  })
  classesWithoutAttendance!: number;
  @ApiProperty({ format: 'date', nullable: true, type: String })
  paidOn!: string | null;
}

export class EarningConceptDto {
  @ApiProperty({ enum: earningConceptKinds })
  kind!: (typeof earningConceptKinds)[number];
  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'BOB centavos; null while «Por calcular»',
  })
  amountCentavos!: number | null;
  @ApiProperty({
    nullable: true,
    type: String,
    description: '«4 × Bs 50 · 1 × Bs 80»',
  })
  detail!: string | null;
  @ApiProperty({
    format: 'date',
    nullable: true,
    type: String,
    description: 'The day a bonus still to be decided is decided',
  })
  decidedOn!: string | null;
}

export class EarningEvaluationsDto {
  @ApiProperty() paidCount!: number;
  @ApiProperty({ description: 'BOB centavos' }) paidCentavos!: number;
  @ApiProperty() pendingCount!: number;
  @ApiProperty({ description: 'BOB centavos' }) pendingCentavos!: number;
}

// Follow-up 339a, «Lo que ganaste por mes» (M10p, M10q, M10c, M10n).
export class OwnMonthEarningsDto {
  @ApiProperty({ example: '2026-12' }) month!: string;
  @ApiProperty({ description: 'BOB centavos earned on the month’s dates' })
  totalCentavos!: number;
  @ApiProperty({ description: 'BOB centavos of it already paid' })
  paidCentavos!: number;
  @ApiProperty({ description: 'BOB centavos of it to collect' })
  pendingCentavos!: number;
  @ApiProperty({
    description: '«hasta hoy»: a part is still to be decided (Coordinator)',
  })
  untilToday!: boolean;
  @ApiProperty({ type: [EarningPeriodDto] }) periods!: EarningPeriodDto[];
  @ApiProperty({
    type: [EarningConceptDto],
    nullable: true,
    description: 'Only for the Coordinator',
  })
  concepts!: EarningConceptDto[] | null;
  @ApiProperty({
    type: EarningEvaluationsDto,
    nullable: true,
    description: 'Only for a Nutritionist',
  })
  evaluations!: EarningEvaluationsDto | null;
}

export class OwnEarlierMonthDto {
  @ApiProperty({ example: '2026-11' }) month!: string;
  @ApiProperty({ description: 'BOB centavos' }) totalCentavos!: number;
  @ApiProperty({ description: 'BOB centavos' }) paidCentavos!: number;
  @ApiProperty({ format: 'date', nullable: true, type: String })
  lastPaidOn!: string | null;
  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Coordinator only: her base',
  })
  baseCentavos!: number | null;
  @ApiProperty({
    nullable: true,
    type: Number,
    description: 'Coordinator only: new Clients and the bonus',
  })
  bonusesCentavos!: number | null;
  @ApiProperty({
    format: 'date',
    nullable: true,
    type: String,
    description:
      'Coordinator only: the day her renewal bonus is decided, while it is not',
  })
  bonusDecidedOn!: string | null;
  @ApiProperty({
    format: 'uuid',
    nullable: true,
    type: String,
    description: 'Coordinator only: her statement of that month (E-M06e)',
  })
  statementId!: string | null;
  @ApiProperty({
    description:
      'A Nutritionist’s month paid as a month, before each Evaluation was paid apart (E-M10n)',
  })
  paidByMonth!: boolean;
}

const monthText = (month: Date) => civilText(month).slice(0, 7);
const optionalDay = (value: Date | null) =>
  value === null ? null : civilText(value);

export const toOwnMonthEarningsDto = (
  view: MonthEarnings,
): OwnMonthEarningsDto => ({
  ...view,
  month: monthText(view.month),
  periods: view.periods.map((period) => ({
    ...period,
    periodStart: civilText(period.periodStart),
    periodEnd: civilText(period.periodEnd),
    paidOn: optionalDay(period.paidOn),
  })),
  concepts:
    view.concepts?.map((concept) => ({
      ...concept,
      decidedOn: optionalDay(concept.decidedOn),
    })) ?? null,
});

export const toOwnEarlierMonthDtos = (
  months: Awaited<ReturnType<OwnEarnings['listMonths']>>,
): OwnEarlierMonthDto[] =>
  months.map((month) => ({
    ...month,
    month: monthText(month.month),
    lastPaidOn: optionalDay(month.lastPaidOn),
    bonusDecidedOn: optionalDay(month.bonusDecidedOn),
  }));
