import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { z } from 'zod';
import { ClientPhotoDto } from '../client/client-discovery.dto';

const uuid = z.uuid();

// ADM-001 slices D and E: the oversight lists and the income report.
const paging = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
};

// The agenda needs a range; one Client's file (WEB-040) may leave it out to
// read all her Evaluations. Half a range is refused.
export const parseEvaluationListQuery = (value: unknown) =>
  z
    .strictObject({
      from: z.iso.datetime().optional(),
      until: z.iso.datetime().optional(),
      clientId: uuid.optional(),
      nutritionistStaffMemberId: uuid.optional(),
      branchId: uuid.optional(),
      ...paging,
    })
    .refine(({ from, until, clientId }) =>
      from === undefined || until === undefined
        ? from === until && clientId !== undefined
        : new Date(from) < new Date(until),
    )
    .transform(({ from, until, ...input }) => ({
      ...input,
      ...(from === undefined || until === undefined
        ? {}
        : { from: new Date(from), until: new Date(until) }),
    }))
    .safeParse(value);

export const parseSearchListQuery = (value: unknown) =>
  z
    .strictObject({
      query: z.string().trim().min(1).max(80).optional(),
      ...paging,
    })
    .safeParse(value);

export const parseIncomeQuery = (value: unknown) =>
  z
    .strictObject({
      from: z.iso.datetime(),
      until: z.iso.datetime(),
      branchId: uuid.optional(),
    })
    .refine(({ from, until }) => new Date(from) < new Date(until))
    .transform(({ from, until, ...input }) => ({
      ...input,
      from: new Date(from),
      until: new Date(until),
    }))
    .safeParse(value);

export class AdminEvaluationDto {
  @ApiProperty({ format: 'uuid' }) evaluationId!: string;
  @ApiProperty() clientName!: string;
  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'The Client photo (FIX-041), null while her initials stand in',
  })
  clientPhoto!: ClientPhotoDto | null;
  @ApiProperty({ format: 'uuid' }) nutritionistStaffMemberId!: string;
  @ApiProperty() nutritionistName!: string;
  @ApiProperty({ format: 'uuid' }) branchId!: string;
  @ApiProperty() branchName!: string;
  @ApiProperty({ format: 'date-time' }) startsAt!: Date;
  @ApiProperty({ format: 'date-time' }) endsAt!: Date;
  @ApiProperty({
    enum: ['first', 'follow_up'],
    description: "Derived from the Client's earlier booked Evaluations",
  })
  kind!: 'first' | 'follow_up';
  @ApiPropertyOptional({
    enum: ['paid', 'included'],
    description:
      '«Pagada» or «Incluida» (staff usability 2.1). A paid one is only released («Liberar horario»), never cancelled.',
  })
  coverage?: 'paid' | 'included';
  @ApiPropertyOptional({
    description:
      'Of a paid one: false until its transfer is approved. Until then it is cancelled, never released, and its payment rejected',
  })
  paymentApproved?: boolean;
  @ApiPropertyOptional({
    description:
      'She did not come («No asistió»). Only a list of one Client has these',
  })
  missed?: boolean;
  @ApiPropertyOptional({
    format: 'uuid',
    description: 'The Client, to open her file from the detail (BG-9)',
  })
  clientId?: string;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description: 'The Client phone for «Escribirle por WhatsApp» (BG-9)',
  })
  clientPhone?: string | null;
  @ApiPropertyOptional({
    type: String,
    nullable: true,
    description:
      'The Plan the Client has today (BG-9, owner decision 2.1); null without one',
  })
  planName?: string | null;
  @ApiPropertyOptional({
    type: String,
    format: 'date',
    nullable: true,
    description: 'That Plan’s last day (Bolivia date); null without one',
  })
  planEndsOn?: string | null;
}

export class AdminEvaluationPageDto {
  @ApiProperty({ type: AdminEvaluationDto, isArray: true })
  items!: AdminEvaluationDto[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
}

export class AdminReferralDto {
  @ApiProperty({ format: 'uuid' }) referralId!: string;
  @ApiProperty() referrerName!: string;
  @ApiProperty({
    description: 'Every Referral of the referrer, searched or not',
  })
  referrerReferralCount!: number;
  @ApiProperty() referredName!: string;
  @ApiProperty({ format: 'date-time' }) registeredAt!: Date;
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    deprecated: true,
    description: 'Deprecated (PAY-005): no Referral is awarded any more',
  })
  awardedAt!: Date | null;
  @ApiProperty({
    enum: ['pending', 'awarded'],
    deprecated: true,
    description: 'Deprecated (PAY-005): no Referral is awarded any more',
  })
  state!: 'pending' | 'awarded';
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description:
      'When the referred Client’s first Plan purchase was confirmed (a guest pass is none), or null',
  })
  firstPurchaseAt!: Date | null;
  @ApiProperty({
    enum: ['none', 'owed', 'granted'],
    description:
      'The host’s extra class for the invite (BKM-014): granted, owed to her next Plan, or none yet',
  })
  inviteReward!: 'none' | 'owed' | 'granted';
  @ApiProperty({
    type: String,
    format: 'date-time',
    nullable: true,
    description: 'When the extra class was granted, or null',
  })
  inviteRewardGrantedAt!: Date | null;
}

export class AdminReferralPageDto {
  @ApiProperty({ type: AdminReferralDto, isArray: true })
  items!: AdminReferralDto[];
  @ApiProperty() page!: number;
  @ApiProperty() pageSize!: number;
  @ApiProperty() totalItems!: number;
  @ApiProperty({
    deprecated: true,
    description:
      "Deprecated (PAY-005): the studio's Referrals awarded before Credit was retired",
  })
  awardedCount!: number;
  @ApiProperty({
    description: "The studio's pending Referrals, whatever the search",
  })
  pendingCount!: number;
}

export class IncomeByMethodDto {
  @ApiProperty() cash!: number;
  @ApiProperty() transfer!: number;
  @ApiProperty({
    deprecated: true,
    description: 'Deprecated (PAY-005): Credit-only Payments carry no money',
  })
  credit_only!: number;
}

export class IncomeByKindDto {
  @ApiProperty({ description: 'Plan Payments, BOB centavos' }) plan!: number;
  @ApiProperty({ description: 'Evaluation Payments, BOB centavos' })
  evaluation!: number;
}

export class IncomeMonthDto {
  @ApiProperty({
    format: 'date',
    description: 'First day of the Bolivia month',
  })
  month!: string;
  @ApiProperty() totalCentavos!: number;
}

export class FounderMembershipDto {
  @ApiProperty({ format: 'uuid' }) membershipId!: string;
  @ApiProperty({ minimum: 1, maximum: 40 }) number!: number;
  @ApiProperty() clientName!: string;
  @ApiProperty({
    type: ClientPhotoDto,
    nullable: true,
    description: 'The Client photo (FIX-041), null while her initials stand in',
  })
  clientPhoto!: ClientPhotoDto | null;
  @ApiProperty({ format: 'date-time' }) since!: Date;
  @ApiProperty({ enum: ['active', 'lost'] }) status!: 'active' | 'lost';
}

export class FounderMembershipPageDto {
  @ApiProperty({ type: FounderMembershipDto, isArray: true })
  items!: FounderMembershipDto[];
  @ApiProperty() granted!: number;
  @ApiProperty() places!: number;
}

export class IncomeSaleDto {
  @ApiProperty({ format: 'uuid' }) paymentId!: string;
  @ApiProperty({ description: 'List price, BOB centavos' })
  planPriceCentavos!: number;
  @ApiProperty({ description: 'Discount stored on the Payment, BOB centavos' })
  discountCentavos!: number;
  @ApiProperty({ type: String, nullable: true }) discountReason!: string | null;
  @ApiProperty({ description: 'Amount paid, BOB centavos' })
  amountDueCentavos!: number;
}

export class VoidedIncomeDto {
  @ApiProperty({ format: 'uuid' }) paymentId!: string;
  @ApiProperty({ format: 'uuid' }) clientId!: string;
  @ApiProperty({ description: 'Why the Administrator voided the sale' })
  voidReason!: string;
  @ApiProperty({ description: 'Left out of the totals, BOB centavos' })
  amountDueCentavos!: number;
  @ApiProperty({ format: 'date-time' }) voidedAt!: Date;
}

export class IncomeReportDto {
  @ApiProperty({ format: 'date-time' }) from!: Date;
  @ApiProperty({ format: 'date-time' }) until!: Date;
  @ApiProperty({ type: String, format: 'uuid', nullable: true }) branchId!:
    string | null;
  @ApiProperty({ description: 'Confirmed Payments, BOB centavos' })
  totalCentavos!: number;
  @ApiProperty({
    description: 'List price of the confirmed sales, BOB centavos',
  })
  listPriceCentavos!: number;
  @ApiProperty({
    description: 'Discounts on the confirmed sales, BOB centavos',
  })
  discountCentavos!: number;
  @ApiProperty({ type: IncomeByMethodDto }) byMethod!: IncomeByMethodDto;
  @ApiProperty({ type: IncomeByKindDto }) byKind!: IncomeByKindDto;
  @ApiProperty({ type: IncomeMonthDto, isArray: true })
  months!: IncomeMonthDto[];
  @ApiProperty({
    type: IncomeSaleDto,
    isArray: true,
    description: 'Sales that carry a discount, with list price and amount paid',
  })
  sales!: IncomeSaleDto[];
  @ApiProperty({ format: 'date-time' }) generatedAt!: Date;
  @ApiProperty({
    type: VoidedIncomeDto,
    isArray: true,
    description:
      'Voided sales in the window. Visible with their reason, never in the totals.',
  })
  voided!: VoidedIncomeDto[];
}
