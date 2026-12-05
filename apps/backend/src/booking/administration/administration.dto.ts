import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';
import {
  deprecatedDurationMonths,
  isValidPlanValidity,
} from '../catalog/plan-validity';
import { branchContactInput } from '../catalog/branch-contact';
import { BranchWhatsappNumberDto } from '../catalog/branch-contact.dto';

const uuid = z.uuid();
const civilDate = z.iso.date();
const text = (max: number) => z.string().trim().min(1).max(max);

// ---------- Catalog ----------

export class AdminBranchDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() address!: string;
  @ApiProperty({ type: String, nullable: true }) mapsUrl!: string | null;
  @ApiProperty({ type: BranchWhatsappNumberDto, isArray: true })
  whatsappNumbers!: BranchWhatsappNumberDto[];
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  archivedAt!: Date | null;
}

export class BranchInputDto {
  @ApiProperty({ maxLength: 80 }) name!: string;
  @ApiProperty({ maxLength: 160 }) address!: string;
  @ApiProperty({
    type: String,
    nullable: true,
    required: false,
    maxLength: 500,
    example: 'https://maps.app.goo.gl/mnNDYQfm1F5TAUGy7',
    description: 'https Google Maps link; omit to keep, empty or null clears.',
  })
  mapsUrl?: string | null;
  @ApiProperty({
    type: BranchWhatsappNumberDto,
    isArray: true,
    required: false,
    maxItems: 5,
    description: 'Replaces the list in this order; omit to keep it.',
  })
  whatsappNumbers?: BranchWhatsappNumberDto[];
}

export class AdminClassTypeDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty() description!: string;
  @ApiProperty() defaultCapacity!: number;
  @ApiProperty({ type: String, nullable: true }) equipmentNeeds!: string | null;
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  archivedAt!: Date | null;
}

export class ClassTypeInputDto {
  @ApiProperty({ maxLength: 80 }) name!: string;
  @ApiProperty({ maxLength: 280 }) description!: string;
  @ApiProperty({ minimum: 1, maximum: 100 }) defaultCapacity!: number;
  @ApiProperty({ type: String, nullable: true, required: false })
  equipmentNeeds?: string | null;
}

export class AdminPlanDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty() name!: string;
  @ApiProperty({ enum: [30, 60, 90] }) durationDays!: number;
  @ApiProperty({
    type: Number,
    minimum: 1,
    maximum: 7,
    nullable: true,
    description: 'Advice the apps show, never enforced (booking ADR-0016)',
  })
  recommendedWeeklyClasses!: number | null;
  @ApiProperty({ type: String, maxLength: 20, nullable: true })
  badge!: string | null;
  @ApiProperty({
    enum: [1, 2, 3],
    deprecated: true,
    description: 'durationDays / 30, for builds that still read months',
  })
  durationMonths!: number;
  @ApiProperty() classAllowance!: number;
  @ApiProperty({ description: 'BOB centavos' }) priceCentavos!: number;
  @ApiProperty() displayOrder!: number;
  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  hiddenAt!: Date | null;
}

export class PlanInputDto {
  @ApiProperty({ maxLength: 80 }) name!: string;
  @ApiProperty({ enum: [30, 60, 90] }) durationDays!: number;
  @ApiProperty({
    type: Number,
    minimum: 1,
    maximum: 7,
    nullable: true,
    description: 'Advice the apps show, never enforced (booking ADR-0016)',
  })
  recommendedWeeklyClasses!: number | null;
  @ApiProperty({
    type: String,
    maxLength: 20,
    nullable: true,
    description: 'A short label on the Plan card, such as «Ideal para empezar»',
  })
  badge!: string | null;
  @ApiProperty({ minimum: 1 }) classAllowance!: number;
  @ApiProperty({ minimum: 1, description: 'BOB centavos' })
  priceCentavos!: number;
  @ApiProperty({ minimum: 0 }) displayOrder!: number;
}

export const toAdminPlanDto = <Plan extends { durationDays: number }>(
  plan: Plan,
): Plan & { durationMonths: number } => ({
  ...plan,
  durationMonths: deprecatedDurationMonths(plan.durationDays),
});

export class PlanVisibilityDto {
  @ApiProperty() visible!: boolean;
}

export const parseBranchInput = (value: unknown) =>
  z
    .strictObject({ name: text(80), address: text(160) })
    .extend(branchContactInput.shape)
    .safeParse(value);

export const parseClassTypeInput = (value: unknown) =>
  z
    .strictObject({
      name: text(80),
      description: text(280),
      defaultCapacity: z.int().min(1).max(100),
      equipmentNeeds: z.string().trim().max(160).nullable().optional(),
    })
    .transform((input) => ({
      ...input,
      equipmentNeeds: input.equipmentNeeds ?? null,
    }))
    .safeParse(value);

export const parsePlanInput = (value: unknown) =>
  z
    .strictObject({
      name: text(80),
      durationDays: z.union([z.literal(30), z.literal(60), z.literal(90)]),
      recommendedWeeklyClasses: z.int().min(1).max(7).nullable(),
      badge: z
        .string()
        .trim()
        .max(20)
        .nullable()
        .transform((badge) => (badge === '' ? null : badge)),
      classAllowance: z.int().min(1).max(1000),
      priceCentavos: z.int().min(1),
      displayOrder: z.int().min(0),
    })
    .refine(isValidPlanValidity, { path: ['durationDays'] })
    .safeParse(value);

export const parsePlanVisibility = (value: unknown) =>
  z.strictObject({ visible: z.boolean() }).safeParse(value);

// ---------- Schedules and Sessions ----------

export class AdminSessionScheduleDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ format: 'uuid' }) classTypeId!: string;
  @ApiProperty({ format: 'uuid' }) trainerStaffMemberId!: string;
  @ApiProperty({
    minimum: 1,
    maximum: 7,
    description: 'ISO weekday, Monday = 1',
  })
  weekday!: number;
  @ApiProperty({ example: '09:00', description: 'Bolivia wall clock' })
  startsAtLocal!: string;
  @ApiProperty({ minimum: 5, maximum: 240 }) durationMinutes!: number;
  @ApiProperty() capacity!: number;
  @ApiProperty({ format: 'date' }) effectiveFrom!: string;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'Exclusive end',
  })
  effectiveUntil!: string | null;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description: 'BKM-018: first paused date, or null when not paused',
  })
  pausedFrom!: string | null;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    description:
      'BKM-018: first date with Sessions again (exclusive), or null: paused until resumed, or not paused',
  })
  pausedUntil!: string | null;
  @ApiProperty() classTypeName!: string;
}

export class SessionScheduleInputDto {
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ format: 'uuid' }) classTypeId!: string;
  @ApiProperty({ format: 'uuid' }) trainerStaffMemberId!: string;
  @ApiProperty({ minimum: 1, maximum: 7 }) weekday!: number;
  @ApiProperty({ example: '09:00' }) startsAtLocal!: string;
  @ApiProperty({ minimum: 5, maximum: 240 }) durationMinutes!: number;
  @ApiProperty({ minimum: 1 }) capacity!: number;
  @ApiProperty({ format: 'date', description: 'Vigente desde, today or later' })
  effectiveFrom!: string;
  @ApiProperty({
    type: String,
    format: 'date',
    nullable: true,
    required: false,
    description:
      'Exclusive end, after effectiveFrom (BKM-018); null for no end. Left out, a new series has no end and a replacement keeps the old end',
  })
  effectiveUntil?: string | null;
}

export class SessionScheduleEndInputDto {
  @ApiProperty({ format: 'date' }) effectiveFrom!: string;
}

export class SessionScheduleCreationDto {
  @ApiProperty({ type: AdminSessionScheduleDto })
  schedule!: AdminSessionScheduleDto;
  @ApiProperty() created!: number;
  @ApiProperty({
    description: 'Occurrences skipped for overlapping a scheduled Session',
  })
  skipped!: number;
}

export class SessionScheduleReplacementDto {
  @ApiProperty({ type: AdminSessionScheduleDto })
  ended!: AdminSessionScheduleDto;
  @ApiProperty({ type: AdminSessionScheduleDto })
  replacement!: AdminSessionScheduleDto;
  @ApiProperty() cancelledSessions!: number;
  @ApiProperty({ description: 'Booked or exception Sessions left unchanged' })
  keptSessions!: number;
  @ApiProperty() created!: number;
  @ApiProperty() skipped!: number;
}

export class SessionScheduleEndDto {
  @ApiProperty({ type: AdminSessionScheduleDto })
  schedule!: AdminSessionScheduleDto;
  @ApiProperty() cancelledSessions!: number;
  @ApiProperty() keptSessions!: number;
}

export class AdminSessionDto {
  @ApiProperty({ format: 'uuid' }) id!: string;
  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  sessionScheduleId!: string | null;
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ format: 'uuid' }) classTypeId!: string;
  @ApiProperty({ format: 'uuid' }) trainerStaffMemberId!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: Date;
  @ApiProperty({ format: 'date-time' }) endsAt!: Date;
  @ApiProperty() capacity!: number;
  @ApiProperty({ enum: ['scheduled', 'cancelled'] }) state!:
    'scheduled' | 'cancelled';
  @ApiProperty() isException!: boolean;
}

export class SessionInputDto {
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty({ format: 'uuid' }) classTypeId!: string;
  @ApiProperty({ format: 'uuid' }) trainerStaffMemberId!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: string;
  @ApiProperty({ minimum: 5, maximum: 240 }) durationMinutes!: number;
  @ApiProperty({
    required: false,
    description: 'Defaults to the Class Type capacity',
  })
  capacity?: number;
}

export class SessionChangeDto {
  @ApiProperty({ format: 'uuid', required: false })
  trainerStaffMemberId?: string;
  @ApiProperty({ format: 'date-time', required: false }) startsAt?: string;
  @ApiProperty({ minimum: 5, maximum: 240, required: false })
  durationMinutes?: number;
  @ApiProperty({ required: false }) capacity?: number;
}

// How long a Session or weekly row lasts (booking ADR-0004).
export const sessionMinutes = z.int().min(5).max(240);

const toCivilDate = (value: string) => new Date(`${value}T00:00:00.000Z`);

const scheduleFields = {
  branchId: uuid,
  classTypeId: uuid,
  trainerStaffMemberId: uuid,
  weekday: z.int().min(1).max(7),
  startsAtLocal: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  durationMinutes: sessionMinutes,
  capacity: z.int().min(1).max(100),
};

// BKM-018: «Vigente hasta», optional, as an exclusive end date or null.
export const scheduleEndField = civilDate.nullable().optional();

export const toScheduleEnd = (value: string | null | undefined) =>
  value === undefined || value === null ? value : toCivilDate(value);

export const parseScheduleInput = (value: unknown) =>
  z
    .strictObject({
      ...scheduleFields,
      effectiveFrom: civilDate,
      effectiveUntil: scheduleEndField,
    })
    .transform((input) => ({
      ...input,
      effectiveFrom: toCivilDate(input.effectiveFrom),
      effectiveUntil: toScheduleEnd(input.effectiveUntil),
    }))
    .safeParse(value);

export const parseScheduleEnd = (value: unknown) =>
  z
    .strictObject({ effectiveFrom: civilDate })
    .transform((input) => ({ effectiveFrom: toCivilDate(input.effectiveFrom) }))
    .safeParse(value);

export const parseSessionInput = (value: unknown) =>
  z
    .strictObject({
      branchId: uuid,
      classTypeId: uuid,
      trainerStaffMemberId: uuid,
      startsAt: z.iso.datetime(),
      durationMinutes: sessionMinutes,
      capacity: z.int().min(1).max(100).optional(),
    })
    .transform(({ startsAt, ...input }) => ({
      ...input,
      startsAt: new Date(startsAt),
    }))
    .safeParse(value);

export const parseSessionChange = (value: unknown) =>
  z
    .strictObject({
      trainerStaffMemberId: uuid.optional(),
      startsAt: z.iso.datetime().optional(),
      durationMinutes: sessionMinutes.optional(),
      capacity: z.int().min(1).max(100).optional(),
    })
    .refine((input) => Object.keys(input).length > 0, 'Nothing to change')
    .transform(({ startsAt, ...input }) => ({
      ...input,
      ...(startsAt === undefined ? {} : { startsAt: new Date(startsAt) }),
    }))
    .safeParse(value);

export const parseScheduleQuery = (value: unknown) =>
  z.strictObject({ branchId: uuid.optional() }).safeParse(value);
